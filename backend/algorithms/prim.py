"""Algorithme de Prim pour un arbre couvrant de poids minimal.

FICHIER PROVISOIRE, à remplacer par votre propre prim.py (voir README.md).
"""


def prim(graph, start):
    visited = [start]
    mst = []
    total_cost = 0

    while len(visited) < len(graph):
        min_weight = float("inf")
        min_edge = None

        for u in visited:
            for v, weight in graph[u]:
                if v not in visited and weight < min_weight:
                    min_weight = weight
                    min_edge = (u, v, weight)

        if min_edge is None:
            break

        u, v, weight = min_edge
        visited.append(v)
        mst.append(min_edge)
        total_cost += weight

    return mst, total_cost
