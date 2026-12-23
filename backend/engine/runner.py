"""Runs an algorithm file on a graph and returns the trace the viewer plays back."""

import ast
import hashlib
import os
import platform
import sys

from . import notes_kruskal, notes_prim
from .adapters import ADAPTERS
from .graph import Graph
from .tracer import Tracer, encode

FOLDER = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "algorithms")
NOTES = {"prim": notes_prim, "kruskal": notes_kruskal}


# --------------------------------------------------------------------------
# Source files
# --------------------------------------------------------------------------
def read_source(algorithm):
    with open(os.path.join(FOLDER, ADAPTERS[algorithm].file), encoding="utf-8") as f:
        return f.read()


def sections(algorithm, source):
    """Match the written explanations to real line numbers in this source."""
    lines = [l.strip() for l in source.splitlines()]
    found = []
    for sec in NOTES[algorithm].SECTIONS:
        if sec["first"] not in lines:
            continue
        first = lines.index(sec["first"])
        if sec["last"] not in lines[first:]:
            continue
        last = lines.index(sec["last"], first)
        found.append({"id": sec["id"], "title": sec["title"], "first": first + 1, "last": last + 1,
                      "quick": sec["quick"], "detail": sec["detail"]})
    return found or _outline(source)


def _outline(source):
    """Sections for a file we have no written explanation for: one per function and loop."""
    out = []
    for node in ast.walk(ast.parse(source)):
        if isinstance(node, (ast.FunctionDef, ast.For, ast.While)):
            kind = "Fonction " + node.name if isinstance(node, ast.FunctionDef) else \
                "Boucle " + ("for" if isinstance(node, ast.For) else "while")
            out.append({"id": f"l{node.lineno}", "title": kind, "first": node.lineno, "last": node.end_lineno,
                        "quick": None, "detail": None})
    return sorted(out, key=lambda s: (s["first"], -s["last"]))


def _names(source):
    """Variables of each function in the order in which the code introduces them."""
    out = {}
    for fn in ast.parse(source).body:
        if not isinstance(fn, ast.FunctionDef):
            continue
        order = [a.arg for a in fn.args.args]

        def visit(node):
            if isinstance(node, (ast.ListComp, ast.SetComp, ast.DictComp, ast.GeneratorExp, ast.Lambda)):
                return
            if isinstance(node, ast.Name) and isinstance(node.ctx, ast.Store) and node.id not in order:
                order.append(node.id)
            for child in ast.iter_child_nodes(node):
                visit(child)

        for statement in fn.body:
            visit(statement)
        out[fn.name] = order
    return out


def describe(algorithm):
    cls, source = ADAPTERS[algorithm], read_source(algorithm)
    return {"id": algorithm, "title": cls.title, "file": cls.file, "source": source,
            "standIn": "FICHIER PROVISOIRE" in source, "sections": sections(algorithm, source), "names": _names(source),
            "digest": hashlib.sha1(source.encode()).hexdigest()[:10]}


# --------------------------------------------------------------------------
# One sentence per step
# --------------------------------------------------------------------------
class _Context:
    """What a note can look at: the record, the variables and the previous values."""

    def __init__(self, graph, record, frames, state, previous, changed):
        self.graph, self.rec, self.state, self.previous = graph, record, state, previous
        self.changed = {name for name, _ in changed}
        self.main, self.top = frames[0][1], frames[-1][1]

    def name(self, v, article="le"):
        """« le sommet T (Terminal principal) », also after « du » and « au », with a capital, or without « sommet »."""
        label = self.graph.labels.get(v, v)
        return (f"{article} sommet " if article else "") + v + (f" ({label})" if label != v else "")

    @staticmethod
    def edge(u, v):
        return f"{u}–{v}"

    def part(self, i):
        parts = self.rec["cond"]["parts"]
        return parts[i]["value"] if i < len(parts) else None

    def side(self, part, i):
        value = self.rec["cond"]["parts"][part]["sides"][i]
        return "∞" if value == {"$": "inf"} else value

    def before(self, name):
        return self.previous.get(name)


def _plain(value):
    if isinstance(value, dict) and "$" in value:
        return "∞" if value["$"] == "inf" else value["$"]
    if isinstance(value, dict) and "$t" in value:
        return "(" + ", ".join(str(_plain(v)) for v in value["$t"]) + ")"
    if isinstance(value, list):
        return "[" + ", ".join(str(_plain(v)) for v in value[:6]) + (", …" if len(value) > 6 else "") + "]"
    if isinstance(value, dict):
        n = len(next(iter(value.values())))
        return f"{n} élément{'s' if n > 1 else ''}"
    return repr(value) if isinstance(value, str) else value


def _generic(text, record, changed):
    """A truthful sentence for a line without a written note."""
    if record["phase"] == "call":
        return f"Cette ligne appelle {record['call']['name']}()."
    if record["phase"] == "return":
        return f"{record['fn']}() renvoie {_plain(record['returned'])}."
    cond = record.get("cond")
    if cond:
        tail = {"if": ("donc le bloc indenté s’exécute", "donc le bloc indenté est ignoré"),
                "while": ("donc la boucle fait un tour de plus", "donc la boucle se termine")}[cond["kind"]]
        return f"{cond['text']} vaut {cond['value']}, {tail[0] if cond['value'] else tail[1]}."
    if record.get("loop") == "next":
        loop = record["loops"][-1]
        of = f" sur {loop['of']}" if loop["of"] else ""
        return f"Tour {loop['n']}{of} de cette boucle."
    if record.get("loop") == "end":
        return "La boucle n’a plus d’élément à traiter, elle se termine."
    if changed:
        return "Nouvelles valeurs : " + ", ".join(f"{n} = {_plain(v)}" for n, v in changed[:3]) + "."
    return f"Python exécute {text}."


# --------------------------------------------------------------------------
# Running
# --------------------------------------------------------------------------
class _Counting(int):
    """A weight that counts how often it is compared. Behaves like an int otherwise."""

    count = 0

    def _compare(name):
        base = getattr(int, name)

        def method(self, other):
            _Counting.count += 1
            return base(self, other)
        return method

    __lt__, __le__, __gt__, __ge__ = map(_compare, ("__lt__", "__le__", "__gt__", "__ge__"))
    __hash__ = int.__hash__


def count_comparisons(algorithm, graph, start=None, source=None):
    """Run the untouched file once more with weights that count their comparisons."""
    adapter = ADAPTERS[algorithm](graph, start)
    space = {"__name__": "algorithm"}
    exec(compile(source or read_source(algorithm), adapter.file, "exec"), space)
    if any(not isinstance(w, int) for *_, w in graph.edges):
        return None
    function, args = adapter.prepare(space, _Counting)
    _Counting.count = 0
    function(*args)
    return _Counting.count


def run(algorithm, data, start=None, source=None):
    if algorithm not in ADAPTERS:
        raise ValueError(f"algorithme inconnu : {algorithm!r}")
    graph = Graph(data)
    if not graph.vertices:
        raise ValueError("Le graphe n’a aucun sommet.")
    cls = ADAPTERS[algorithm]
    if cls.needs_start:
        start = start if start in graph.labels else graph.vertices[0]
    else:
        start = None
    source = source if source is not None else read_source(algorithm)
    text = source.splitlines()
    adapter = cls(graph, start)
    notes = NOTES[algorithm].LINES
    steps, memory = [], {"stack": [], "state": {}, "values": {}, "tree": 0, "rejected": 0}
    counts = {"lines": 0, "conditions": 0, "edges": 0, "find": 0, "union": 0, "rounds": 0}

    def on_step(record, frames):
        # -- variables: only what changed since the previous step
        stack = record["frames"]
        old = memory["stack"]
        delta, changed = [], []
        for depth, frame in enumerate(stack):
            known = old[depth]["vars"] if depth < len(old) and old[depth]["fn"] == frame["fn"] else {}
            for name, value in frame["vars"].items():
                if name not in known or known[name] != value:
                    delta.append([depth, name, value])
                    if depth == len(stack) - 1 or depth < len(old):
                        changed.append((name, value))
            for name in known:
                if name not in frame["vars"]:
                    delta.append([depth, name])
        memory["stack"] = stack
        # -- what the algorithm has decided so far
        state = adapter.observe(record, frames)
        state_delta = {k: v for k, v in state.items() if memory["state"].get(k) != v or not steps}
        memory["state"] = state
        # -- explanation
        line = text[record["line"] - 1].strip()
        say, key = None, None
        if line in notes:
            try:
                say, key = notes[line](_Context(graph, record, frames, state, memory["values"], changed))
            except Exception:
                say = None
        if say is None:
            say = _generic(line, record, changed)
        if line not in notes:
            if len(state["tree"]) > memory["tree"]:
                key = "select"
            elif len(state["rejected"]) > memory["rejected"] and algorithm == "kruskal":
                key = "reject"
            elif record["phase"] == "return" and len(frames) == 1:
                key = "end"
            elif not steps:
                key = "start"
        memory["tree"], memory["rejected"] = len(state["tree"]), len(state["rejected"])
        memory["values"] = {k: v for k, v in frames[0][1].items() if isinstance(v, (int, float, str))}
        # -- counters
        counts["conditions"] += 1 if "cond" in record and record["phase"] != "call" else 0
        if record.get("loop") == "next":
            kinds = [l["kind"] for l in record["loops"]]
<<<<<<< HEAD
            if kinds[-1] == "for":
=======
            if kinds[-1] == "for" and (kinds.count("for") == 2 or algorithm == "kruskal"):
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
                counts["edges"] += 1
            if kinds == ["while"]:
                counts["rounds"] += 1
        if record["phase"] == "call" and record["call"]["name"] in counts:
            counts[record["call"]["name"]] += 1
        # -- compact step
        step = {"l": record["line"], "f": [f["fn"] for f in stack], "d": delta, "s": say}
        if record["phase"] != "done":
            step["p"] = record["phase"]
        if record["loops"]:
            step["o"] = [[l["line"], l["kind"], l["target"], l["n"], l["of"]] for l in record["loops"]]
        for src, dst in (("loop", "e"), ("cond", "c"), ("call", "call")):
            if record.get(src) is not None:
                step[dst] = record[src] if src != "call" else {"name": record["call"]["name"]}
        if record["phase"] == "return":
            step["r"] = record["returned"]
        if state_delta:
            step["g"] = state_delta
        if key:
            step["k"] = key
        steps.append(step)

    tracer = Tracer(source, cls.file, on_step)
    result = tracer.run(adapter.prepare)
    counts["lines"] = tracer.lines_run
    counts["comparisons"] = count_comparisons(algorithm, graph, start, source)
    final = memory["state"]
    return {
        "algorithm": algorithm, "start": start, "file": cls.file,
        "python": platform.python_version(), "where": "browser" if sys.platform == "emscripten" else "server",
        "digest": hashlib.sha1(source.encode()).hexdigest()[:10],
        "steps": steps, "returned": encode(result),
        "result": {"tree": final["tree"], "total": final["total"], "rejected": final["rejected"],
                   "spanning": len(final["tree"]) == len(graph.vertices) - 1},
        "counts": counts,
    }
