"""Connects an algorithm file to the viewer.

This is the only place that knows the *names* used inside prim.py and
kruskal.py. If your files call things differently, change the strings in
``NAMES`` and ``entry``. If your function expects another input shape, change
``args``. If your code is written as a class, build the object in ``prepare``.
"""


def look(frame, path):
    """Value of a variable. A dotted path such as "uf.parent" reads an attribute of an object."""
    name, *attributes = path.split(".")
    value = frame.get(name)
    for a in attributes:
        value = getattr(value, a, None)
    return value


class Adapter:
    needs_start = False
    NAMES = {}

    def __init__(self, graph, start=None):
        self.graph, self.start = graph, start
        self.rejected = []
        self.finished = False

    def args(self, weight):
        raise NotImplementedError

    def prepare(self, space, weight=lambda w: w):
        """The function to watch and its arguments, given everything the file defines."""
        if self.entry not in space:
            raise NameError(f"{self.file} ne définit pas de fonction {self.entry}().")
        return space[self.entry], self.args(weight)

    def pair(self, item):
        """(u, v, weight) or (weight, u, v) or (u, v) -> edge id."""
        if not isinstance(item, (tuple, list)):
            return None
        ends = [x for x in item if isinstance(x, str) and x in self.graph.labels]
        return self.graph.edge_id(ends[0], ends[1]) if len(ends) >= 2 and ends[0] != ends[1] else None

    def edge_at(self, frame):
        """The edge named by the loop variables, if they name one."""
        u, v = look(frame, self.NAMES["u"]), look(frame, self.NAMES["v"])
        return self.graph.edge_id(u, v) if isinstance(u, str) and isinstance(v, str) and u != v else None


class Prim(Adapter):
    file = "prim.py"
    entry = "prim"
    title = "Prim"
    needs_start = True
    NAMES = {"visited": "visited", "tree": "mst", "best": "min_edge", "total": "total_cost", "u": "u", "v": "v"}

    def __init__(self, graph, start):
        super().__init__(graph, start)
        self.joined = []  # visited vertices in the order in which they joined, also if the file uses a set

    def args(self, weight):
        return self.graph.adjacency(weight), self.start

    def observe(self, record, frames):
        g, n, here = self.graph, self.NAMES, frames[0][1]
        found = list(look(here, n["visited"]) or [])
        self.joined = [v for v in self.joined if v in found] + sorted(v for v in found if v not in self.joined)
        visited = list(self.joined)
        tree = [e for e in map(self.pair, look(here, n["tree"]) or []) if e]
        looking = None
        if [l["kind"] for l in record["loops"]].count("for") >= 2 and record.get("loop") != "end":
            looking = self.edge_at(here)
        best = self.pair(look(here, n["best"]))
        cond = record.get("cond")
        if looking and cond and cond["parts"][0]["value"] is False and looking not in tree and looking not in self.rejected:
            self.rejected.append(looking)
        if record["phase"] == "return" and len(frames) == 1:
            self.finished = True
        inside = set(visited)
        frontier = [] if self.finished else [
            g.edge_id(u, v) for u, v, _ in g.edges if (u in inside) != (v in inside)]
        return {"visited": visited, "tree": tree, "look": looking, "best": None if best in tree else best,
                "rejected": list(self.rejected), "frontier": frontier, "total": look(here, n["total"]) or 0}


class Kruskal(Adapter):
    file = "kruskal.py"
    entry = "kruskal"
    title = "Kruskal"
    NAMES = {"tree": "mst", "total": "total_cost", "u": "u", "v": "v", "parent": "parent"}

    def __init__(self, graph, start=None):
        super().__init__(graph)
        self.previous = None  # the edge of the previous turn

    def args(self, weight):
        return list(self.graph.vertices), self.graph.edge_list(weight)

    def observe(self, record, frames):
        n, here = self.NAMES, frames[0][1]
        tree = [e for e in map(self.pair, look(here, n["tree"]) or []) if e]
        looking = None
        loops = record["loops"] or ([{"kind": "for"}] if len(frames) > 1 else [])
        if loops and record.get("loop") != "end":
            looking = self.edge_at(here)
        cond = record.get("cond")
        if (looking and len(frames) == 1 and cond and cond["kind"] == "if" and cond["value"] is False
                and self._about_roots(cond)):
            self._reject(looking, tree)
        # whatever the file tests: an edge that was not accepted before the next one is taken has been rejected
        if looking != self.previous and looking:
            self._reject(self.previous, tree)
            self.previous = looking
        return {"visited": [], "tree": tree, "look": looking, "best": None, "rejected": list(self.rejected),
                "frontier": [], "total": look(here, n["total"]) or 0, "groups": self._groups(look(here, n["parent"]))}

    def _reject(self, edge, tree):
        if edge and edge not in tree and edge not in self.rejected:
            self.rejected.append(edge)

    def _about_roots(self, cond):
        sides = cond["parts"][0].get("sides") or []
        return len(sides) == 2 and all(isinstance(s, str) and s in self.graph.labels for s in sides)

    def _groups(self, parent):
        """Root of every vertex, read by following pointers without changing them."""
        if not isinstance(parent, dict):
            return None
        out = []
        for v in self.graph.vertices:
            seen = set()
            while v in parent and parent[v] != v and v not in seen:
                seen.add(v)
                v = parent[v]
            out.append(v)
        return out


ADAPTERS = {"prim": Prim, "kruskal": Kruskal}
