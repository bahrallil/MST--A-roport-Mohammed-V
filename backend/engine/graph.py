"""The graph handed to the algorithms, plus the two input shapes they expect."""


class Graph:
    def __init__(self, data):
        self.vertices = [str(v["id"]) for v in data["vertices"]]
        if len(set(self.vertices)) != len(self.vertices):
            raise ValueError("Deux sommets portent le même nom.")
        self.labels = {str(v["id"]): v.get("label") or str(v["id"]) for v in data["vertices"]}
        self.edges, self.ids = [], {}
        for i, e in enumerate(data["edges"]):
            u, v, w = str(e["u"]), str(e["v"]), e["w"]
            if u not in self.labels or v not in self.labels:
                raise ValueError(f"L’arête {u}–{v} utilise un sommet inconnu.")
            if u == v:
                raise ValueError(f"Le sommet {u} ne peut pas être relié à lui-même.")
            if frozenset((u, v)) in self.ids:
                raise ValueError(f"L’arête {u}–{v} figure deux fois dans le graphe.")
            if isinstance(w, float) and w.is_integer():
                w = int(w)
            self.edges.append((u, v, w))
            self.ids[frozenset((u, v))] = str(e.get("id") or f"e{i}")

    def edge_id(self, u, v):
        return self.ids.get(frozenset((u, v)))

    def adjacency(self, weight=lambda w: w):
        """{vertex: [(neighbour, weight), ...]}, the shape prim.py reads."""
        out = {v: [] for v in self.vertices}
        for u, v, w in self.edges:
            out[u].append((v, weight(w)))
            out[v].append((u, weight(w)))
        return out

    def edge_list(self, weight=lambda w: w):
        """[(u, v, weight), ...], the shape kruskal.py reads."""
        return [(u, v, weight(w)) for u, v, w in self.edges]
