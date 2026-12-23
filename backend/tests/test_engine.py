"""python -m pytest   (needs requirements-dev.txt)"""

import ast
import json
import os
import random

import networkx as nx
import pytest

from backend.engine import runner
from backend.engine.adapters import ADAPTERS
from backend.engine.graph import Graph

HERE = os.path.dirname(os.path.abspath(__file__))
with open(os.path.join(HERE, "..", "..", "data", "graphs.json"), encoding="utf-8") as f:
    PRESETS = json.load(f)


def make(n, p, seed, high=20):
    r = random.Random(seed)
    names = [chr(65 + i) for i in range(n)]
    pairs = [(a, b) for i, a in enumerate(names) for b in names[i + 1:]]
    chosen = [e for e in pairs if r.random() < p]
    r.shuffle(chosen)
    return {"vertices": [{"id": v} for v in names],
            "edges": [{"id": f"e{i}", "u": a, "v": b, "w": r.randint(1, high)} for i, (a, b) in enumerate(chosen)]}


def reference(data):
    g = nx.Graph()
    g.add_nodes_from(v["id"] for v in data["vertices"])
    g.add_weighted_edges_from((e["u"], e["v"], e["w"]) for e in data["edges"])
    return g, sum(d["weight"] for *_, d in nx.minimum_spanning_edges(g, data=True))


def plain(algorithm, data, start):
    """The same file, executed without any instrumentation."""
    space = {}
    exec(runner.read_source(algorithm), space)
    function, args = ADAPTERS[algorithm](Graph(data), start).prepare(space)
    return function(*args)


GRAPHS = [make(2 + s % 9, 0.35 + (s % 5) * 0.15, s, 6 if s % 3 else 40) for s in range(150)]


@pytest.mark.parametrize("algorithm", ["prim", "kruskal"])
def test_matches_networkx_and_plain_run(algorithm):
    connected = 0
    for data in GRAPHS + list(PRESETS.values()):
        start = data["vertices"][0]["id"]
        trace = runner.run(algorithm, data, start)
        graph, best = reference(data)
<<<<<<< HEAD
        returned = plain(algorithm, data, start)
        if algorithm == "prim":
            assert trace["returned"] == returned, "watching the code must not change its result"
            by_id = {Graph(data).edge_id(u, v): (u, v, w) for u, v, w in Graph(data).edges}
            edges = [by_id[e] for e in trace["result"]["tree"]]
            total = sum(w for *_, w in edges)
            assert len(edges) == len(returned) - 1
        else:
            edges, total = returned
=======
        edges, total = plain(algorithm, data, start)
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
        assert trace["result"]["total"] == total, "watching the code must not change its result"
        assert len(trace["result"]["tree"]) == len(edges)
        if nx.is_connected(graph):
            connected += 1
            assert total == best
            assert trace["result"]["spanning"]
            chosen = nx.Graph()
            chosen.add_nodes_from(graph)
            chosen.add_edges_from((u, v) for u, v, _ in edges)
            assert nx.is_tree(chosen)
        else:
            assert not trace["result"]["spanning"]
            if algorithm == "kruskal":
                assert total == best  # a minimum spanning forest
    assert connected > 60


@pytest.mark.parametrize("algorithm", ["prim", "kruskal"])
def test_every_step_points_at_code(algorithm):
    source = runner.read_source(algorithm)
    statements = {n.lineno for n in ast.walk(ast.parse(source)) if isinstance(n, ast.stmt)}
    tests = {n.lineno for n in ast.walk(ast.parse(source)) if isinstance(n, (ast.If, ast.While))}
    for data in GRAPHS[:60] + list(PRESETS.values()):
        for step in runner.run(algorithm, data)["steps"]:
            assert step["l"] in statements
            assert step["s"]
            if "c" in step:
                assert step["l"] in tests
                assert isinstance(step["c"]["value"], bool)


@pytest.mark.parametrize("algorithm", ["prim", "kruskal"])
def test_conditions_agree_with_the_path_taken(algorithm):
    """After a test, the next line in the same function must be the branch the value announces."""
    tree = ast.parse(runner.read_source(algorithm))
    body = {n.lineno: {m.lineno for s in n.body for m in ast.walk(s) if isinstance(m, ast.stmt)}
            for n in ast.walk(tree) if isinstance(n, (ast.If, ast.While))}
    checked = 0
    for data in GRAPHS[:60]:
        steps = runner.run(algorithm, data)["steps"]
        for i, step in enumerate(steps):
            if "c" not in step or step.get("p") == "return":
                continue
            depth = len(step["f"])
            follow = next((s for s in steps[i + 1:] if len(s["f"]) <= depth), None)
            if follow is None or len(follow["f"]) < depth:
                continue
            assert (follow["l"] in body[step["l"]]) == step["c"]["value"]
            checked += 1
    assert checked > 500


def rebuild(steps):
    """Replays the compact deltas the way the interface does."""
    stack = []
    for step in steps:
        stack = [dict(stack[i]) if i < len(stack) else {} for i in range(len(step["f"]))]
        for item in step["d"]:
            if len(item) == 3:
                stack[item[0]][item[1]] = item[2]
            else:
                stack[item[0]].pop(item[1], None)
        yield step, stack


@pytest.mark.parametrize("algorithm", ["prim", "kruskal"])
def test_variables_and_picture_describe_the_same_moment(algorithm):
    for data in GRAPHS[:80]:
        graph, state = Graph(data), {}
        for step, stack in rebuild(runner.run(algorithm, data)["steps"]):
            state.update(step.get("g", {}))
            mst = stack[0].get("mst", [])
<<<<<<< HEAD
            if algorithm == "kruskal":
                assert state["tree"] == [graph.edge_id(*e["$t"][:2]) for e in mst]
            if "total_cost" in stack[0]:
                assert state["total"] == stack[0]["total_cost"]
            if algorithm == "prim":
                assert state["visited"] == stack[0].get("v", [])
=======
            assert state["tree"] == [graph.edge_id(*e["$t"][:2]) for e in mst]
            if "total_cost" in stack[0]:
                assert state["total"] == stack[0]["total_cost"]
            if algorithm == "prim":
                assert state["visited"] == stack[0].get("visited", [])
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5


def test_airport_example():
    airport = PRESETS["airport"]
    ids = {e.get("id") or f"e{i}": (e["u"], e["v"]) for i, e in enumerate(airport["edges"])}
    results = {a: runner.run(a, airport, "T")["result"] for a in ("prim", "kruskal")}
    assert results["prim"]["total"] == results["kruskal"]["total"] == 45
    assert set(results["prim"]["tree"]) == set(results["kruskal"]["tree"])
    assert len(ids) == 14
    graph, _ = reference(airport)
    costs = [sum(d["weight"] for *_, d in t.edges(data=True)) for t in nx.SpanningTreeIterator(graph)]
    assert min(costs) == 45 and costs.count(45) == 1  # checked against every spanning tree


def test_other_files_still_run():
    """A file without written notes gets generic sentences instead of wrong ones."""
<<<<<<< HEAD
    source = runner.read_source("prim").replace("minimum", "smallest")
    trace = runner.run("prim", PRESETS["airport"], "T", source)
    assert len(trace["returned"]) == 8
    assert all(s["s"] for s in trace["steps"])


=======
    source = runner.read_source("prim").replace("min_weight", "smallest").replace("FICHIER PROVISOIRE", "")
    trace = runner.run("prim", PRESETS["airport"], "T", source)
    assert trace["result"]["total"] == 45
    assert all(s["s"] for s in trace["steps"])


HEAP_PRIM = """
import heapq

def prim(graph, start):
    visited = {start}
    mst = []
    total_cost = 0
    queue = [(w, start, v) for v, w in graph[start]]
    heapq.heapify(queue)
    while queue:
        weight, u, v = heapq.heappop(queue)
        if v in visited:
            continue
        visited.add(v)
        mst.append((u, v, weight))
        total_cost += weight
        for nxt, w in graph[v]:
            if nxt not in visited:
                heapq.heappush(queue, (w, v, nxt))
    return mst, total_cost
"""

>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
CLASS_KRUSKAL = """
class UnionFind:
    def __init__(self, vertices):
        self.parent = {v: v for v in vertices}

    def find(self, x):
        while self.parent[x] != x:
            x = self.parent[x]
        return x

    def union(self, a, b):
        a, b = self.find(a), self.find(b)
        if a == b:
            return False
        self.parent[b] = a
        return True

class Network:
    def __init__(self, vertices):
        self.vertices = vertices
        self.links = []

    def add(self, u, v, w):
        self.links.append((w, u, v))

    def kruskal(self):
        uf = UnionFind(self.vertices)
        result = []
        cost = 0
        for w, u, v in sorted(self.links):
            if uf.union(u, v):
                result.append((u, v, w))
                cost += w
        return result, cost
"""


def test_other_designs_need_only_an_adapter(monkeypatch):
<<<<<<< HEAD
    """Classes instead of functions."""
    airport = PRESETS["airport"]
=======
    """A heap instead of a scan, and classes instead of functions."""
    airport = PRESETS["airport"]
    trace = runner.run("prim", airport, "T", HEAP_PRIM)
    assert trace["result"]["total"] == 45 and trace["result"]["spanning"]

>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
    class Classes(ADAPTERS["kruskal"]):
        NAMES = {"tree": "result", "total": "cost", "u": "u", "v": "v", "parent": "uf.parent"}

        def prepare(self, space, weight=lambda w: w):
            network = space["Network"](list(self.graph.vertices))
            for u, v, w in self.graph.edge_list(weight):
                network.add(u, v, w)
            return network.kruskal, ()

    monkeypatch.setitem(runner.ADAPTERS, "kruskal", Classes)
    trace = runner.run("kruskal", airport, None, CLASS_KRUSKAL)
    assert trace["result"]["total"] == 45
    assert trace["result"]["rejected"][:4] == ["TC", "SO", "TM", "CF"]
    assert any(name == "uf.parent" for s in trace["steps"] for _, name, *_ in s["d"])
    groups = [s["g"]["groups"] for s in trace["steps"] if s.get("g", {}).get("groups")]
    assert len(set(groups[0])) == 8 and len(set(groups[-1])) == 1


def test_bad_input():
    with pytest.raises(ValueError):
        runner.run("prim", {"vertices": [{"id": "A"}], "edges": [{"u": "A", "v": "A", "w": 1}]})
    with pytest.raises(ValueError):
        runner.run("boruvka", PRESETS["airport"])
