<<<<<<< HEAD
"""Algorithme de Kruskal pour un arbre couvrant de poids minimal, avec Union-Find.

FICHIER PROVISOIRE, à remplacer par votre propre kruskal.py (voir README.md).
"""


=======
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
def find(parent, i):
    if parent[i] != i:
        parent[i] = find(parent, parent[i])
    return parent[i]


def union(parent, rank, a, b):
    if rank[a] < rank[b]:
        a, b = b, a
    parent[b] = a
    if rank[a] == rank[b]:
        rank[a] += 1


def kruskal(vertices, edges):
    parent = {v: v for v in vertices}
    rank = {v: 0 for v in vertices}
    mst = []
    total_cost = 0

    sorted_edges = sorted(edges, key=lambda edge: edge[2])

    for u, v, weight in sorted_edges:
        root_u = find(parent, u)
        root_v = find(parent, v)

        if root_u != root_v:
            union(parent, rank, root_u, root_v)
            mst.append((u, v, weight))
            total_cost += weight

        if len(mst) == len(vertices) - 1:
            break

    return mst, total_cost
