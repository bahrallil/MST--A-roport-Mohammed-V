"""Explications du fichier kruskal.py provisoire. Voir notes_prim.py pour la façon dont elles sont retrouvées."""

SECTIONS = [
    {
        "id": "find", "title": "find : trouver la composante d’un sommet",
        "first": "def find(parent, i):", "last": "return parent[i]",
        "quick": {
            "does": "Suit les pointeurs parent depuis le sommet i jusqu’à la racine de sa composante.",
            "why": "Deux sommets sont déjà reliés exactement quand ils ont la même racine. Cela évite de parcourir tout le graphe.",
            "uses": "parent, qui donne pour chaque sommet le sommet suivant en direction de la racine.",
            "changes": "parent[i] pointe ensuite directement vers la racine, ce qui raccourcit les recherches suivantes.",
        },
        "detail": {
            "steps": [
                ["if parent[i] != i:", "Une racine est son propre parent. Si i n’est pas une racine, la recherche doit continuer."],
                ["parent[i] = find(parent, parent[i])", "Appelle find sur le parent, puis enregistre la réponse. C’est la compression de chemin."],
                ["return parent[i]", "À ce stade, parent[i] est la racine."],
            ],
            "loop": "Il n’y a pas de boucle. La fonction s’appelle elle-même une fois pour chaque pointeur entre i et la racine.",
            "conditions": "Le test est faux pour une racine, et c’est ce qui arrête la récursivité.",
            "structures": "Lit parent et réécrit les entrées rencontrées en chemin.",
            "math": "Il s’agit des composantes connexes de la forêt construite jusqu’ici. La racine sert de nom à chacune.",
            "visual": "La pile d’appels montre la récursivité. Dans le dessin d’Union-Find, les flèches du chemin sont rattachées à la racine.",
        },
    },
    {
        "id": "union", "title": "union : fusionner deux composantes",
        "first": "def union(parent, rank, a, b):", "last": "rank[a] += 1",
        "quick": {
            "does": "Réunit deux composantes en faisant d’une racine le parent de l’autre.",
            "why": "Dès qu’un câble relie deux composantes, elles n’en forment plus qu’une et doivent avoir la même racine.",
            "uses": "parent pour les pointeurs, rank comme majorant de la hauteur de chaque arbre.",
            "changes": "Une entrée de parent change. Si les deux arbres avaient le même rang, celui de la nouvelle racine augmente de 1.",
        },
        "detail": {
            "steps": [
                ["if rank[a] < rank[b]:", "Détermine quel arbre a le rang le plus élevé, c’est-à-dire en pratique le plus haut."],
                ["a, b = b, a", "Échange les noms pour que a ait toujours le rang le plus élevé."],
                ["parent[b] = a", "La racine de rang inférieur pointe maintenant vers l’autre racine."],
                ["if rank[a] == rank[b]:", "L’égalité des rangs est le seul cas où la hauteur peut augmenter."],
                ["rank[a] += 1", "Tient compte du niveau supplémentaire."],
            ],
            "loop": "Aucune. union s’exécute en temps constant une fois les racines connues.",
            "conditions": "Le premier test garde les arbres plats, car il accroche toujours le rang inférieur sous le rang supérieur. Le second garde rank exact.",
            "structures": "Une écriture dans parent, au plus une dans rank.",
            "math": "Avec l’union par rang et la compression de chemin, m opérations sur n sommets coûtent O(m · α(n)), où α croît si lentement qu’elle reste inférieure à 5 pour tout n rencontré en pratique.",
            "visual": "Deux composantes prennent la même couleur.",
        },
    },
    {
        "id": "setup", "title": "Partir de n composantes séparées",
        "first": "def kruskal(vertices, edges):", "last": "total_cost = 0",
        "quick": {
            "does": "Place chaque installation dans sa propre composante et prépare un résultat vide.",
            "why": "Avant la pose du premier câble, aucune installation n’est reliée à une autre.",
            "uses": "vertices, une liste de noms, et edges, une liste de tuples (u, v, weight).",
            "changes": "parent associe chaque sommet à lui-même, rank associe 0 à chaque sommet, mst est vide, total_cost vaut 0.",
        },
        "detail": {
            "steps": [
                ["parent = {v: v for v in vertices}", "Chaque sommet est son propre parent, donc chaque sommet est une racine."],
                ["rank = {v: 0 for v in vertices}", "Un sommet isolé est un arbre de hauteur 0."],
                ["mst = []", "Recevra les arêtes retenues."],
                ["total_cost = 0", "Cumule leurs poids."],
            ],
            "loop": "Deux dictionnaires en compréhension, qui passent chacun une fois par chaque sommet.",
            "conditions": "Aucune.",
            "structures": "Deux dictionnaires indexés par sommet. Avec des sommets numérotés à partir de 0, de simples tableaux suffiraient.",
            "math": "C’est une forêt de n arbres à un seul sommet. Chaque arête retenue diminuera de un le nombre d’arbres.",
            "visual": "Chaque sommet a sa propre couleur. Toutes les arêtes sont grises.",
        },
    },
    {
        "id": "sort", "title": "Trier les arêtes par coût",
        "first": "sorted_edges = sorted(edges, key=lambda edge: edge[2])", "last": "sorted_edges = sorted(edges, key=lambda edge: edge[2])",
        "quick": {
            "does": "Construit une nouvelle liste avec les arêtes de la moins chère à la plus chère.",
            "why": "Kruskal examine les arêtes dans cet ordre. La première arête qui relie deux composantes est donc aussi la moins chère qui le fasse.",
            "uses": "edges, et une petite fonction qui choisit le poids, edge[2], comme clé de tri.",
            "changes": "sorted_edges est créée. La liste d’origine reste intacte.",
        },
        "detail": {
            "steps": [["sorted_edges = sorted(edges, key=lambda edge: edge[2])", "sorted renvoie une nouvelle liste. La fonction clé lui indique de comparer la position 2 de chaque tuple, le poids. Les arêtes de même poids gardent leur ordre d’origine."]],
            "loop": "Le tri de Python fait les boucles en interne, avec O(E log E) comparaisons dans le pire des cas.",
            "conditions": "Aucune dans ce fichier.",
            "structures": "Crée une seconde liste de E tuples.",
            "math": "C’est l’ordre glouton. Le tri est la partie la plus coûteuse de l’algorithme : O(E log E), ce qui revient à O(E log V).",
            "visual": "La file des arêtes apparaît par coût croissant.",
        },
    },
    {
        "id": "take", "title": "Prendre l’arête suivante",
        "first": "for u, v, weight in sorted_edges:", "last": "root_v = find(parent, v)",
        "quick": {
            "does": "Prend l’arête la moins chère parmi celles qui restent et cherche la composante de chaque extrémité.",
            "why": "Comparer les deux racines indique si l’arête créerait un cycle.",
            "uses": "sorted_edges et la fonction find.",
            "changes": "u, v, weight, root_u et root_v reçoivent de nouvelles valeurs. find peut aussi raccourcir des pointeurs parent.",
        },
        "detail": {
            "steps": [
                ["for u, v, weight in sorted_edges:", "Décompose un tuple par tour, par poids croissant."],
                ["root_u = find(parent, u)", "Le nom de la composante qui contient u."],
                ["root_v = find(parent, v)", "Le nom de la composante qui contient v."],
            ],
            "loop": "Au plus E tours. Elle s’arrête en général plus tôt, dès que l’arbre est complet.",
            "conditions": "Aucune ici. La décision vient ensuite.",
            "structures": "Lit un tuple et appelle find deux fois.",
            "math": "Une arête crée un cycle exactement quand ses deux extrémités sont déjà reliées, c’est-à-dire quand elles sont dans la même composante.",
            "visual": "L’arête devient jaune et l’élément suivant de la file est marqué.",
        },
    },
    {
        "id": "decide", "title": "Retenir l’arête ou la rejeter",
        "first": "if root_u != root_v:", "last": "total_cost += weight",
        "quick": {
            "does": "Retient l’arête si elle relie deux composantes différentes. Sinon, l’arête est rejetée.",
            "why": "Une arête à l’intérieur d’une composante créerait un cycle et ajouterait un coût sans rien relier de nouveau.",
            "uses": "root_u, root_v, la fonction union, mst et total_cost.",
            "changes": "Si l’arête est retenue, les deux composantes fusionnent, mst reçoit une arête et total_cost augmente. Sinon, rien ne change.",
        },
        "detail": {
            "steps": [
                ["if root_u != root_v:", "Des racines différentes signifient des composantes différentes."],
                ["union(parent, rank, root_u, root_v)", "Les fusionne, pour reconnaître plus tard les arêtes à l’intérieur de la nouvelle composante."],
                ["mst.append((u, v, weight))", "Enregistre l’arête retenue."],
                ["total_cost += weight", "Ajoute son coût."],
            ],
            "loop": "S’exécute une fois par arête examinée.",
            "conditions": "Vrai : on retient l’arête. Faux : elle créerait un cycle, elle est donc rejetée définitivement.",
            "structures": "Une union et un ajout en fin de liste.",
            "math": "Propriété de la coupe : séparez les sommets en deux parties, la composante de u et tous les autres. Toutes les arêtes moins chères ont déjà été traitées. Celle-ci a donc un coût minimal parmi celles qui traversent la coupe, et elle est sûre.",
            "visual": "Les arêtes retenues deviennent vertes, les arêtes rejetées deviennent rouges.",
        },
    },
    {
        "id": "stop", "title": "S’arrêter quand l’arbre est complet",
        "first": "if len(mst) == len(vertices) - 1:", "last": "break",
        "quick": {
            "does": "Quitte la boucle dès que n − 1 arêtes ont été retenues.",
            "why": "Un arbre couvrant à n sommets a exactement n − 1 arêtes. Toutes les arêtes restantes seraient rejetées.",
            "uses": "Les longueurs de mst et de vertices.",
            "changes": "Rien, mais break termine la boucle.",
        },
        "detail": {
            "steps": [
                ["if len(mst) == len(vertices) - 1:", "Compare le nombre d’arêtes retenues au nombre nécessaire."],
                ["break", "Laisse de côté les arêtes qui sont encore dans la file."],
            ],
            "loop": "Sans break, le résultat serait le même, mais chaque arête restante serait encore examinée.",
            "conditions": "Vrai une seule fois, après la dernière arête retenue.",
            "structures": "Aucune n’est modifiée.",
            "math": "n sommets et n − 1 arêtes sans cycle forment un arbre couvrant.",
            "visual": "Les arêtes jamais atteintes restent grises.",
        },
    },
    {
        "id": "result", "title": "Renvoyer l’arbre",
        "first": "return mst, total_cost", "last": "return mst, total_cost",
        "quick": {
            "does": "Renvoie les arêtes retenues et leur coût total.",
            "why": "Le programme appelant a besoin des deux : quels câbles poser, et combien ils coûtent ensemble.",
            "uses": "mst et total_cost.",
            "changes": "Rien. La fonction se termine.",
        },
        "detail": {
            "steps": [["return mst, total_cost", "Renvoie un couple. Si le graphe n’est pas connexe, mst contient moins de n − 1 arêtes et décrit une forêt couvrante de poids minimal."]],
            "loop": "Aucune.", "conditions": "Aucune.", "structures": "Aucune n’est modifiée.",
            "math": "Chaque arête retenue était sûre et chaque arête rejetée était inutile, donc le résultat est un arbre couvrant de poids minimal.",
            "visual": "Seules les arêtes vertes comptent désormais.",
        },
    },
]


def _members(c, root):
    groups = c.state.get("groups") or []
    members = [v for v, r in zip(c.graph.vertices, groups) if r == root]
    return "{" + ", ".join(members) + "}"


def take(c):
    if c.rec.get("loop") == "end":
        need = len(c.graph.vertices) - 1
        if len(c.main["mst"]) < need:
            return f"Il n’y a plus d’arêtes, et seules {len(c.main['mst'])} des {need} nécessaires ont été retenues. Le graphe n’est pas connexe.", None
        return "Il n’y a plus d’arêtes à examiner.", None
    u, v, w = c.main["u"], c.main["v"], c.main["weight"]
    turn = c.rec["loops"][-1]["n"]
    first = "On prend l’arête la moins chère de toutes" if turn == 1 else "On prend l’arête suivante dans l’ordre des coûts"
    return f"{first} : {c.edge(u, v)}, de coût {w}, entre {c.name(u, '')} et {c.name(v, '')}.", "consider"


def roots(which):
    def note(c):
        vertex = c.main[which]
        if c.rec["phase"] == "call":
            return f"On demande à find la composante {c.name(vertex, 'du')}.", None
        return f"{c.name(vertex, 'Le')} est dans la composante de racine {c.main['root_' + which]}.", None
    return note


def decide(c):
    u, v, w = c.main["u"], c.main["v"], c.main["weight"]
    a, b = c.main["root_u"], c.main["root_v"]
    if c.rec["cond"]["value"]:
        return f"Les racines sont différentes ({a} et {b}), donc {c.edge(u, v)} relie deux composantes séparées et ne crée pas de cycle. On la retient.", None
    return (f"Les sommets {u} et {v} ont déjà la même racine, {a}. Ils sont reliés, donc {c.edge(u, v)} créerait un cycle. "
            f"On la rejette, même si elle ne coûte que {w}."), "reject"


def merged(c):
    if c.rec["phase"] == "call":
        return f"On fusionne la composante de {c.main['root_u']} avec celle de {c.main['root_v']}.", None
    return f"La composante fusionnée est {_members(c, _root(c, c.main['u']))}.", None


def _root(c, vertex):
    return (c.state.get("groups") or [None])[c.graph.vertices.index(vertex)]


def total(c):
    u, v = c.main["u"], c.main["v"]
    need = len(c.graph.vertices) - 1 - len(c.main["mst"])
    tail = f"Il en faut encore {'une' if need == 1 else need}." if need else "Cela fait n − 1 arêtes, donc l’arbre est complet."
    return f"L’arête {c.edge(u, v)} fait partie de l’arbre. Le coût passe de {c.before('total_cost')} à {c.main['total_cost']}. {tail}", "select"


def enough(c):
    have, need = len(c.main["mst"]), len(c.graph.vertices) - 1
    if c.rec["cond"]["value"]:
        left = len(c.main["sorted_edges"]) - c.rec["loops"][-1]["n"]
        rest = f" Les {left} arêtes restantes n’ont pas besoin d’être examinées." if left > 1 else " La dernière arête n’a pas besoin d’être examinée." if left else ""
        return f"{have} arêtes retenues : un arbre à {need + 1} sommets ne peut pas en avoir plus.{rest}", None
    return f"{have} {'arêtes retenues' if have > 1 else 'arête retenue'} sur {need}, on continue donc avec la suivante.", None


def is_root(c):
    i = c.top["i"]
    p = c.side(0, 0)
    if c.rec["cond"]["value"]:
        return f"{i} pointe vers {p}, donc {i} n’est pas une racine. On continue à suivre les pointeurs.", None
    return f"{i} est son propre parent, donc {i} est la racine de sa composante.", None


def compress(c):
    i = c.top["i"]
    if c.rec["phase"] == "call":
        return f"On appelle find à nouveau, cette fois sur {c.rec['call']['args'][1][1]}.", None
    root = c.top["parent"][i]
    if "parent" not in c.changed:
        return f"{i} pointait déjà directement vers la racine, {root}, donc rien ne change.", None
    return f"{i} pointe maintenant directement vers la racine, {root}. La prochaine recherche depuis {i} sera plus courte.", None


def count(c):
    n = len(c.main["mst"])
    return f"{n} arêtes" if n > 1 else f"{n} arête"


LINES = {
    "if parent[i] != i:": is_root,
    "parent[i] = find(parent, parent[i])": compress,
    "return parent[i]": lambda c: (f"find renvoie la racine : {c.top['parent'][c.top['i']]}.", None),
    "if rank[a] < rank[b]:": lambda c: (
        (f"{c.top['b']} a un rang plus élevé que {c.top['a']}, donc on échange leurs rôles." if c.rec["cond"]["value"]
         else f"Le rang de {c.top['a']} n’est pas inférieur à celui de {c.top['b']}. Aucun échange n’est nécessaire."), None),
    "a, b = b, a": lambda c: (f"On échange : {c.top['a']} sera la racine de la composante fusionnée.", None),
    "parent[b] = a": lambda c: (f"{c.top['b']} pointe maintenant vers {c.top['a']}. Les deux composantes n’en font plus qu’une.", None),
    "if rank[a] == rank[b]:": lambda c: (
        ("Les deux arbres avaient le même rang, donc l’arbre fusionné peut avoir un niveau de plus." if c.rec["cond"]["value"]
         else "Les rangs sont différents, donc la hauteur n’augmente pas."), None),
    "rank[a] += 1": lambda c: (f"Le rang de {c.top['a']} est maintenant {c.top['rank'][c.top['a']]}.", None),
    "parent = {v: v for v in vertices}": lambda c: (f"Chacune des {len(c.graph.vertices)} installations est son propre parent : {len(c.graph.vertices)} composantes séparées.", None),
    "rank = {v: 0 for v in vertices}": lambda c: ("Chaque composante a le rang 0, car elle ne contient qu’un sommet.", None),
    "mst = []": lambda c: ("Aucune arête n’a encore été retenue.", None),
    "total_cost = 0": lambda c: ("Le coût commence à 0. Chaque installation est encore isolée.", "start"),
    "sorted_edges = sorted(edges, key=lambda edge: edge[2])": lambda c: (
        f"On trie les {len(c.main['sorted_edges'])} arêtes de la moins chère à la plus chère. Elles seront examinées dans cet ordre.", "sort"),
    "for u, v, weight in sorted_edges:": take,
    "root_u = find(parent, u)": roots("u"),
    "root_v = find(parent, v)": roots("v"),
    "if root_u != root_v:": decide,
    "union(parent, rank, root_u, root_v)": merged,
    "mst.append((u, v, weight))": lambda c: (f"On enregistre {c.edge(c.main['u'], c.main['v'])} comme arête numéro {len(c.main['mst'])} de l’arbre.", None),
    "total_cost += weight": total,
    "if len(mst) == len(vertices) - 1:": enough,
    "break": lambda c: ("On quitte la boucle. L’arbre est complet.", None),
    "return mst, total_cost": lambda c: (f"Résultat : {count(c)} pour un coût total de {c.main['total_cost']}.", "end"),
}
