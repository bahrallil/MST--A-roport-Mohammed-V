"""Pre-records everything the demonstration needs, by running the Python files.

    python tools/record.py

Run it again whenever prim.py, kruskal.py or data/graphs.json changes. The
interface compares a fingerprint of the source code and ignores old recordings.
"""

import json
import os
import random
import statistics
import sys

import networkx as nx

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
from backend.engine import runner  # noqa: E402
from backend.engine.adapters import ADAPTERS  # noqa: E402
from backend.engine.graph import Graph  # noqa: E402

# the source of the interface, and the built copy that python run.py shows
TARGETS = [p for p in (os.path.join(ROOT, "frontend", "public"), os.path.join(ROOT, "web")) if os.path.isdir(p)]


def save(path, value):
    text = json.dumps(value, ensure_ascii=False, separators=(",", ":"))
    for target in TARGETS:
        full = os.path.join(target, path)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        with open(full, "w", encoding="utf-8") as f:
            f.write(text)
    return len(text.encode())


def lines_run(algorithm, graph, start):
    """Lines executed by the untouched file, counted by the interpreter."""
    cls, count, space = ADAPTERS[algorithm], 0, {}
    adapter = cls(graph, start)
    exec(compile(runner.read_source(algorithm), cls.file, "exec"), space)

    def local(frame, event, arg):
        nonlocal count
        count += event == "line"
        return local

    def outer(frame, event, arg):
        return local if frame.f_code.co_filename == cls.file else None

    function, args = adapter.prepare(space)
    sys.settrace(outer)
    try:
        function(*args)
    finally:
        sys.settrace(None)
    return count


def random_connected(n, m, rng):
    """A random tree plus random extra edges, with distinct weights."""
    names = [f"v{i}" for i in range(n)]
    pairs = {frozenset((names[i], names[rng.randrange(i)])) for i in range(1, n)}
    while len(pairs) < m:
        pairs.add(frozenset(rng.sample(names, 2)))
    pairs = sorted(tuple(sorted(p)) for p in pairs)
    rng.shuffle(pairs)
    weights = rng.sample(range(1, 20 * m), m)
    return Graph({"vertices": [{"id": v} for v in names],
                  "edges": [{"u": a, "v": b, "w": w} for (a, b), w in zip(pairs, weights)]})


def measure():
    rng, rows = random.Random(2026), []
    for n in (5, 10, 20, 40, 80, 160):
        for kind, m in (("sparse", 3 * n), ("dense", n * (n - 1) // 2)):
            m = min(m, n * (n - 1) // 2)
            if kind == "dense" and n > 80:
                continue
            sample = [random_connected(n, m, rng) for _ in range(5)]
            row = {"n": n, "m": m, "kind": kind}
            for a in ("prim", "kruskal"):
                row[a] = {
                    "lines": round(statistics.median(lines_run(a, g, g.vertices[0]) for g in sample)),
                    "comparisons": round(statistics.median(runner.count_comparisons(a, g, g.vertices[0]) for g in sample)),
                }
            rows.append(row)
            print(row)
    return rows


def all_spanning_trees(data):
    """Cost of every spanning tree of the airport graph, found by enumeration."""
    g = nx.Graph()
    g.add_weighted_edges_from((e["u"], e["v"], e["w"]) for e in data["edges"])
    costs = [sum(d["weight"] for *_, d in t.edges(data=True)) for t in nx.SpanningTreeIterator(g)]
    return {"count": len(costs), "min": min(costs), "max": max(costs), "mean": round(sum(costs) / len(costs), 1),
            "histogram": [[c, costs.count(c)] for c in range(min(costs), max(costs) + 1)]}


def main():
    with open(os.path.join(ROOT, "data", "graphs.json"), encoding="utf-8") as f:
        graphs = json.load(f)
    size, files = 0, 0
    for name, data in graphs.items():
        for algorithm in ("prim", "kruskal"):
            starts = [None]
            if algorithm == "prim":
                starts = [v["id"] for v in data["vertices"]]
                starts = starts[:1] if data.get("of") else starts
            for start in starts:
                trace = runner.run(algorithm, data, start)
                size += save(f"traces/{name}-{algorithm}{'-' + start if start else ''}.json", trace)
                files += 1
    save("data/algorithms.json", [runner.describe(a) for a in ("prim", "kruskal")])
    save("data/graphs.json", graphs)
    python = {}
    for folder in ("backend", "backend/engine", "backend/algorithms"):
        for file in sorted(os.listdir(os.path.join(ROOT, folder))):
            if file.endswith(".py") and file != "main.py":
                with open(os.path.join(ROOT, folder, file), encoding="utf-8") as f:
                    python[f"{folder}/{file}"] = f.read()
    save("data/python.json", python)  # the same files, for browsers without a server
    save("data/facts.json",
         {"spanning": all_spanning_trees(graphs["airport"]), "measured": measure()})
    print(f"{files} recordings, {size // 1024} KB")


if __name__ == "__main__":
    main()
