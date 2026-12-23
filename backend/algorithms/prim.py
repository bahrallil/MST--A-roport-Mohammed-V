def prim(g, dep, n):
    v = [dep]

    while len(v) < n:
        minimum = float('inf')
        sommet = None

        for i in range(len(g)):

            if g[i][2] < minimum and g[i][0] not in v and g[i][1] in v:
                minimum = g[i][2]
                sommet = g[i][0]

            elif g[i][2] < minimum and g[i][1] not in v and g[i][0] in v:
                minimum = g[i][2]
                sommet = g[i][1]

        if sommet is None:
            break

        v.append(sommet)

    return v
