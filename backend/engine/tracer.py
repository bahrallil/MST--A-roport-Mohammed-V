"""Watches a Python source file execute and records every line it runs.

Two standard mechanisms are combined:

* ``sys.settrace`` makes the interpreter report each line just before it runs.
  Line numbers in the trace therefore come from Python itself, never from us.
* The source is parsed with ``ast`` and every ``if`` / ``while`` test is wrapped
  in a small probe that notes the value and hands it straight back. The file on
  disk is not modified and the algorithm computes exactly what it would
  compute on its own (``backend/tests`` checks that).

Only the standard library is used, so the same module runs under FastAPI and,
unchanged, inside the browser.
"""

import ast
import sys
from types import CodeType

MAX_STEPS = 20000


class TraceLimit(Exception):
    """The run produced more steps than the viewer can use."""


# --------------------------------------------------------------------------
# Values -> JSON. Numbers, strings, booleans, None and lists map to themselves;
# the other Python types are tagged so the viewer can print them as Python does.
# --------------------------------------------------------------------------
def encode(value, depth=0):
    if value is None or isinstance(value, (bool, int, str)):
        return value
    if isinstance(value, float):
        if value == float("inf"):
            return {"$": "inf"}
        if value == float("-inf"):
            return {"$": "-inf"}
        if value != value:
            return {"$": "nan"}
        return int(value) if value.is_integer() else round(value, 6)
    if depth > 5:
        return {"$": "…"}
    if isinstance(value, list):
        return [encode(v, depth + 1) for v in value]
    if isinstance(value, tuple):
        return {"$t": [encode(v, depth + 1) for v in value]}
    if isinstance(value, (set, frozenset)):
        items = [encode(v, depth + 1) for v in value]
        return {"$s": sorted(items, key=repr)}
    if isinstance(value, dict):
        return {"$d": [[encode(k, depth + 1), encode(v, depth + 1)] for k, v in value.items()]}
    if callable(value):
        return {"$": getattr(value, "__name__", "function") + "()"}
    return {"$": type(value).__name__}


def variables(frame):
    """Local variables as JSON. Objects of classes defined in the file are shown attribute by attribute."""
    out = {}
    for name, value in frame.f_locals.items():
        if name.startswith("__"):
            continue
        if type(value).__module__ == "algorithm" and hasattr(value, "__dict__"):
            out.update({f"{name}.{k}": encode(v) for k, v in vars(value).items()})
        else:
            out[name] = encode(value)
    return out


# --------------------------------------------------------------------------
# Source instrumentation
# --------------------------------------------------------------------------
class _Instrumenter(ast.NodeTransformer):
    """Wraps tests of ``if`` and ``while`` so their outcome can be reported."""

    def __init__(self, source):
        self.source = source
        self.conditions = []  # static description of every test, by id

    def _text(self, node):
        return " ".join((ast.get_source_segment(self.source, node) or "").split())

    def _call(self, name, args, like):
        node = ast.Call(func=ast.Name(id=name, ctx=ast.Load()), args=args, keywords=[])
        return ast.fix_missing_locations(ast.copy_location(node, like))

    def _compare(self, node, cid, part):
        """Report the value of each side of a comparison."""
        if not isinstance(node, ast.Compare):
            return node, None
        sides = [node.left, *node.comparators]
        texts = [self._text(s) for s in sides]
        wrapped = [
            self._call("__side__", [ast.Constant(cid), ast.Constant(part), ast.Constant(i), s], s)
            for i, s in enumerate(sides)
        ]
        new = ast.copy_location(ast.Compare(left=wrapped[0], ops=node.ops, comparators=wrapped[1:]), node)
        return new, {"sides": texts, "ops": [_OPS.get(type(o).__name__, "?") for o in node.ops]}

    def _wrap(self, test, kind, line):
        cid = len(self.conditions)
        info = {"kind": kind, "line": line, "text": self._text(test), "parts": []}
        self.conditions.append(info)
        if isinstance(test, ast.BoolOp):
            info["joiner"] = "and" if isinstance(test.op, ast.And) else "or"
            values = []
            for i, value in enumerate(test.values):
                text = self._text(value)
                inner, compare = self._compare(value, cid, i)
                info["parts"].append({"text": text, "compare": compare})
                values.append(self._call("__part__", [ast.Constant(cid), ast.Constant(i), inner], value))
            inner = ast.copy_location(ast.BoolOp(op=test.op, values=values), test)
        else:
            text = self._text(test)
            compared, compare = self._compare(test, cid, 0)
            info["parts"].append({"text": text, "compare": compare})
            inner = self._call("__part__", [ast.Constant(cid), ast.Constant(0), compared], test)
        return self._call("__test__", [ast.Constant(cid), inner], test)

    def visit_If(self, node):
        test = self._wrap(node.test, "if", node.lineno)
        self.generic_visit(node)
        node.test = test
        return node

    def visit_While(self, node):
        test = self._wrap(node.test, "while", node.lineno)
        self.generic_visit(node)
        node.test = test
        return node


_OPS = {
    "Lt": "<", "LtE": "<=", "Gt": ">", "GtE": ">=", "Eq": "==", "NotEq": "!=",
    "In": "in", "NotIn": "not in", "Is": "is", "IsNot": "is not",
}


def _loops(tree):
    """Line ranges of the loops, used to count iterations from line events."""
    out = {}
    for node in ast.walk(tree):
        if isinstance(node, (ast.For, ast.While)):
            size = None
            if isinstance(node, ast.For) and _is_plain(node.iter):
                size = compile(ast.Expression(node.iter), "<size>", "eval")
            target = ast.unparse(node.target) if isinstance(node, ast.For) else None
            if target and target.startswith("(") and target.endswith(")"):
                target = target[1:-1]
            out[node.lineno] = {
                "kind": "for" if isinstance(node, ast.For) else "while",
                "first": node.body[0].lineno,
                "last": node.body[-1].end_lineno,
                "target": target,
                "size": size,
            }
    return out


def _is_plain(node):
    """Names and simple look-ups can be read again without side effects."""
    if isinstance(node, ast.Name):
        return True
    if isinstance(node, ast.Subscript):
        return _is_plain(node.value) and _is_plain(node.slice)
    return isinstance(node, ast.Constant)


# --------------------------------------------------------------------------
# Recorder
# --------------------------------------------------------------------------
class _Frame:
    __slots__ = ("frame", "name", "open", "loops")

    def __init__(self, frame):
        self.frame = frame
        self.name = frame.f_code.co_name
        self.open = None   # the line being executed right now
        self.loops = []    # active loops, outermost first


class Tracer:
    """Executes a function from ``source`` and collects one record per executed line."""

    def __init__(self, source, filename, on_step=None, max_steps=MAX_STEPS):
        self.source = source
        self.filename = filename
        self.max_steps = max_steps
        self.on_step = on_step
        self.steps = []
        self.stack = []
        self.result = None
        tree = ast.parse(source, filename)
        self.loop_info = _loops(tree)
        maker = _Instrumenter(source)
        tree = ast.fix_missing_locations(maker.visit(tree))
        self.conditions = maker.conditions
        self.code: CodeType = compile(tree, filename, "exec")
        self.lines_run = 0

    # -- probes ------------------------------------------------------------
    def _side(self, cid, part, index, value):
        step = self._current()
        if step is not None:
            cond = self._condition(step, cid)
            cond["parts"].setdefault(part, {"sides": {}})["sides"][index] = encode(value)
        return value

    def _part(self, cid, part, value):
        step = self._current()
        if step is not None:
            cond = self._condition(step, cid)
            cond["parts"].setdefault(part, {"sides": {}})["value"] = bool(value)
        return value

    def _test(self, cid, value):
        step = self._current()
        if step is not None:
            self._condition(step, cid)["value"] = bool(value)
        return value

    @staticmethod
    def _condition(step, cid):
        if step.get("cond") is None or step["cond"]["id"] != cid:
            step["cond"] = {"id": cid, "parts": {}, "value": None}
        return step["cond"]

    def _current(self):
        return self.stack[-1].open if self.stack else None

    # -- interpreter events --------------------------------------------------
    def _global(self, frame, event, arg):
        code = frame.f_code
        if event != "call" or code.co_filename != self.filename or code.co_name.startswith("<"):
            return None
        if self.stack:
            caller = self.stack[-1]
            if caller.open is not None:
                self._emit(caller, caller.open, phase="call", call={
                    "name": code.co_name,
                    "args": [[n, encode(frame.f_locals.get(n))] for n in code.co_varnames[:code.co_argcount]],
                })
        self.stack.append(_Frame(frame))
        return self._local

    def _local(self, frame, event, arg):
        if not self.stack or self.stack[-1].frame is not frame:
            return self._local
        top = self.stack[-1]
        if event == "line":
            if top.open and top.open["line"] == frame.f_lineno and frame.f_lineno not in self.loop_info:
                return self._local  # a comprehension reports its own line once per item
            self._close(top, next_line=frame.f_lineno)
            self._enter_line(top, frame.f_lineno)
        elif event == "return":
            if top.open and top.open["line"] != frame.f_lineno:
                # Python 3.14 can reach a return after a finished loop without a line event
                self._close(top, next_line=frame.f_lineno)
                self._enter_line(top, frame.f_lineno)
            self._close(top, returned=(arg,))
            self.stack.pop()
        return self._local

    def _enter_line(self, top, line):
        # leave loops whose body no longer contains the line
        while top.loops and not (top.loops[-1]["line"] == line or
                                 top.loops[-1]["first"] <= line <= top.loops[-1]["last"]):
            top.loops.pop()
        info = self.loop_info.get(line)
        if info and (not top.loops or top.loops[-1]["line"] != line):
            total = None
            if info["size"] is not None:
                try:
                    total = len(eval(info["size"], top.frame.f_globals, dict(top.frame.f_locals)))
                except Exception:
                    total = None
            top.loops.append({"line": line, "kind": info["kind"], "target": info["target"],
                              "first": info["first"], "last": info["last"], "n": 0, "of": total})
        top.open = {"line": line, "cond": None}
        self.lines_run += 1

    def _close(self, top, next_line=None, returned=None):
        step = top.open
        if step is None:
            return
        info = self.loop_info.get(step["line"])
        if info and top.loops and top.loops[-1]["line"] == step["line"]:
            loop = top.loops[-1]
            if next_line is not None and info["first"] <= next_line <= info["last"]:
                loop["n"] += 1
                step["loop"] = "next"
            else:
                step["loop"] = "end"
        self._emit(top, step, phase="return" if returned else "done",
                   returned=None if returned is None else encode(returned[0]))
        top.open = None

    def _emit(self, top, step, phase, returned=None, call=None):
        if len(self.steps) >= self.max_steps:
            raise TraceLimit(f"L’exécution dépasse {self.max_steps} étapes. Essayez avec un graphe plus petit.")
        record = {
            "line": step["line"],
            "fn": top.name,
            "phase": phase,
            "loops": [{k: l[k] for k in ("line", "kind", "target", "n", "of")} for l in top.loops],
            "frames": [{"fn": f.name, "vars": variables(f.frame)} for f in self.stack],
        }
        if step.get("loop"):
            record["loop"] = step["loop"]
        if step.get("cond") is not None and step["cond"]["value"] is not None:
            record["cond"] = self._describe(step["cond"])
        if call is not None:
            record["call"] = call
        if phase == "return":
            record["returned"] = returned
        self.steps.append(record)
        if self.on_step:
            self.on_step(record, [(f.name, f.frame.f_locals) for f in self.stack])

    def _describe(self, cond):
        info = self.conditions[cond["id"]]
        parts = []
        for i, part in enumerate(info["parts"]):
            seen = cond["parts"].get(i)
            entry = {"text": part["text"], "value": None if seen is None else seen.get("value")}
            if seen is not None and part["compare"]:
                entry["sides"] = [seen["sides"].get(j) for j in range(len(part["compare"]["sides"]))]
                entry["ops"] = part["compare"]["ops"]
            parts.append(entry)
        out = {"kind": info["kind"], "text": info["text"], "value": cond["value"], "parts": parts}
        if "joiner" in info:
            out["joiner"] = info["joiner"]
        return out

    # -- run -----------------------------------------------------------------
    def run(self, prepare):
        """``prepare`` receives the names defined by the file and returns the function to watch and its arguments."""
        space = {"__name__": "algorithm", "__side__": self._side, "__part__": self._part, "__test__": self._test}
        exec(self.code, space)
        function, args = prepare(space)
        previous = sys.gettrace()
        sys.settrace(self._global)
        try:
            self.result = function(*args)
        finally:
            sys.settrace(previous)
        return self.result
