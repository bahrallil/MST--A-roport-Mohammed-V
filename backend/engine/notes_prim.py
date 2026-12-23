<<<<<<< HEAD
"""Explications du fichier prim.py .
=======
"""Explications du fichier prim.py provisoire.
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5

Elles sont retrouvées par le texte exact d'une ligne de code. Une explication
ne peut donc jamais désigner une ligne qui n'existe pas. Les lignes sans
explication reçoivent une phrase construite avec ce que Python a signalé.
"""

<<<<<<< HEAD
SECTIONS = [{'id': 'setup', 'title': 'Commencer l’arbre', 'first': 'def prim(g, dep, n):', 'last': 'v = [dep]', 'quick': {'does': 'Crée la liste des sommets de l’arbre, avec le seul sommet de départ.', 'why': 'Prim fait grandir un seul arbre à partir de n’importe quel sommet.', 'uses': 'g (liste d’arêtes (u, v, poids)), dep (départ) et n (nombre de sommets).', 'changes': 'v contient dep.'}, 'detail': {'steps': [['v = [dep]', 'Une liste dont l’ordre est celui d’entrée des sommets dans l’arbre.']], 'loop': 'Aucune.', 'conditions': 'Aucune.', 'structures': 'Une liste.', 'math': 'Un sommet sans arête est un arbre.', 'visual': 'Le sommet de départ est mis en évidence.'}}, {'id': 'round', 'title': 'Un tour par sommet manquant', 'first': 'while len(v) < n:', 'last': 'sommet = None', 'quick': {'does': 'Recommence tant qu’il manque des sommets et remet la recherche à zéro.', 'why': 'Chaque tour ajoute un sommet.', 'uses': 'v, n.', 'changes': 'minimum vaut l’infini et sommet vaut None.'}, 'detail': {'steps': [['while len(v) < n:', 'Compare la taille de l’arbre au nombre de sommets.'], ["minimum = float('inf')", 'Tout poids réel sera plus petit.'], ['sommet = None', 'Aucun sommet trouvé pour ce tour.']], 'loop': 'Au plus n − 1 tours.', 'conditions': 'Vrai tant que l’arbre ne couvre pas tout le graphe.', 'structures': 'Aucune modification de v.', 'math': 'Un arbre à k sommets a k − 1 arêtes.', 'visual': 'Les arêtes qui sortent de l’arbre sont les candidates.'}}, {'id': 'scan', 'title': 'Trouver le sommet le moins cher', 'first': 'for i in range(len(g)):', 'last': 'sommet = g[i][1]', 'quick': {'does': 'Parcourt toutes les arêtes et retient le sommet extérieur atteint au moindre coût.', 'why': 'C’est le choix glouton de Prim.', 'uses': 'g, v, minimum.', 'changes': 'minimum et sommet.'}, 'detail': {'steps': [['for i in range(len(g)):', 'Examine les arêtes une par une.'], ['if g[i][2] < minimum and g[i][0] not in v and g[i][1] in v:', 'Cas où la première extrémité est dehors et la seconde dans l’arbre.'], ['elif g[i][2] < minimum and g[i][1] not in v and g[i][0] in v:', 'Le cas symétrique.']], 'loop': 'Un tour par arête du graphe.', 'conditions': 'Exactement une extrémité doit être dans l’arbre. Avec <, la première arête gagne à poids égal.', 'structures': 'Lit g et v.', 'math': 'Propriété de la coupe : une arête minimale entre l’arbre et le reste appartient à un arbre couvrant minimal.', 'visual': 'L’arête examinée est mise en évidence.'}}, {'id': 'guard', 'title': 'S’arrêter si plus rien n’est accessible', 'first': 'if sommet is None:', 'last': 'break', 'quick': {'does': 'Quitte la boucle si aucun sommet n’a été trouvé.', 'why': 'Le graphe peut être non connexe.', 'uses': 'sommet.', 'changes': 'Rien.'}, 'detail': {'steps': [['break', 'Sort de la boucle while.']], 'loop': 'Quitte le while.', 'conditions': 'Faux sur un graphe connexe.', 'structures': 'Aucune.', 'math': 'Sans arête sortante, il n’existe pas d’arbre couvrant.', 'visual': 'La recherche s’arrête.'}}, {'id': 'grow', 'title': 'Agrandir l’arbre', 'first': 'v.append(sommet)', 'last': 'v.append(sommet)', 'quick': {'does': 'Ajoute le sommet choisi à l’arbre.', 'why': 'Ses arêtes seront candidates au tour suivant.', 'uses': 'sommet.', 'changes': 'v grandit d’un élément.'}, 'detail': {'steps': [['v.append(sommet)', 'Ajout en fin de liste.']], 'loop': 'Une fois par tour.', 'conditions': 'Aucune.', 'structures': 'La liste v.', 'math': 'Ajouter un nouveau sommet ne crée pas de cycle.', 'visual': 'L’arête utilisée devient verte.'}}, {'id': 'result', 'title': 'Renvoyer les sommets', 'first': 'return v', 'last': 'return v', 'quick': {'does': 'Renvoie les sommets dans leur ordre d’entrée.', 'why': 'C’est le résultat de la fonction.', 'uses': 'v.', 'changes': 'Rien.'}, 'detail': {'steps': [['return v', 'La fonction renvoie les sommets ; les arêtes et le coût affichés sont déduits par l’application.']], 'loop': 'Aucune.', 'conditions': 'Aucune.', 'structures': 'Aucune.', 'math': 'Sur un graphe connexe, v contient les n sommets.', 'visual': 'Les arêtes vertes forment l’arbre.'}}]


def current(c):
    return c.graph.edges[c.main["i"]]


def test(c):
    u, v, w = current(c)
    edge = c.edge(u, v)
    if c.rec["cond"]["value"]:
        return f"{edge}, de coût {w}, sort de l’arbre et améliore le minimum.", None
    inside = c.main["v"]
    if u in inside and v in inside:
        return f"Les deux extrémités de {edge} sont déjà dans l’arbre : on passe.", None
    return f"{edge}, de coût {w}, ne remplit pas cette condition.", None
=======
SECTIONS = [
    {
        "id": "setup", "title": "Commencer l’arbre",
        "first": "def prim(graph, start):", "last": "total_cost = 0",
        "quick": {
            "does": "Crée les trois éléments que l’algorithme tient à jour : les installations reliées, les câbles choisis et le coût cumulé.",
            "why": "Prim fait grandir un seul arbre. N’importe quel sommet convient comme départ.",
            "uses": "graph, qui associe à chaque sommet la liste de ses couples (voisin, coût), et start, un sommet.",
            "changes": "visited contient le sommet de départ, mst est vide, total_cost vaut 0.",
        },
        "detail": {
            "steps": [
                ["visited = [start]", "Une liste à un seul élément. Son ordre est celui dans lequel les sommets entrent dans l’arbre. Sur un grand graphe, un ensemble (set) répondrait plus vite à la question « v est-il dans visited ? »."],
                ["mst = []", "Recevra un tuple (u, v, weight) par tour, soit n − 1 en tout."],
                ["total_cost = 0", "Cumule les poids des arêtes choisies."],
            ],
            "loop": "Pas de boucle ici. Ces lignes s’exécutent une seule fois.",
            "conditions": "Aucune.",
            "structures": "Une liste pour les sommets de l’arbre, une liste pour ses arêtes, un nombre.",
            "math": "C’est l’arbre trivial : un sommet, aucune arête. Il est contenu dans un arbre couvrant de poids minimal, et chaque tour suivant conserve cette propriété.",
            "visual": "Le sommet de départ est mis en évidence. Toutes les arêtes sont encore grises.",
        },
    },
    {
        "id": "round", "title": "Un tour par sommet manquant",
        "first": "while len(visited) < len(graph):", "last": "min_edge = None",
        "quick": {
            "does": "Recommence tant qu’il reste une installation à relier, et efface le résultat du tour précédent.",
            "why": "Chaque tour ajoute exactement un sommet, donc n − 1 tours relient les n sommets.",
            "uses": "Les longueurs de visited et de graph, min_weight et min_edge.",
            "changes": "min_weight revient à l’infini et min_edge à None.",
        },
        "detail": {
            "steps": [
                ["while len(visited) < len(graph):", "Compare le nombre de sommets dans l’arbre au nombre de sommets du graphe."],
                ['min_weight = float("inf")', "L’infini est plus grand que n’importe quel coût réel, donc la première arête utilisable le remplace toujours."],
                ["min_edge = None", "None signifie « rien trouvé pour l’instant ». Le code teste cette valeur après le parcours."],
            ],
            "loop": "S’exécute n − 1 fois sur un graphe connexe. Le test est évalué une dernière fois à la fin, où il est faux.",
            "conditions": "Vrai tant qu’il manque des sommets. Faux quand l’arbre couvre le graphe, ce qui termine l’algorithme.",
            "structures": "Seules des longueurs sont lues. Rien n’est ajouté ni retiré.",
            "math": "Un arbre à k sommets a k − 1 arêtes. Quand k atteint n, l’arbre est couvrant.",
            "visual": "Les arêtes candidates s’allument : toutes celles qui ont une extrémité dans l’arbre et l’autre en dehors. Cet ensemble d’arêtes s’appelle la coupe.",
        },
    },
    {
        "id": "scan", "title": "Trouver l’arête la moins chère",
        "first": "for u in visited:", "last": "min_edge = (u, v, weight)",
        "quick": {
            "does": "Examine chaque câble de chaque installation reliée et retient le moins cher de ceux qui mènent à une nouvelle installation.",
            "why": "C’est le choix glouton : l’arête la moins chère qui sort de l’arbre peut toujours être ajoutée sans risque.",
            "uses": "visited, graph[u], min_weight et min_edge.",
            "changes": "min_weight et min_edge changent chaque fois qu’une meilleure arête est trouvée.",
        },
        "detail": {
            "steps": [
                ["for u in visited:", "Prend un par un les sommets déjà reliés."],
                ["for v, weight in graph[u]:", "Prend chaque voisin v de u avec le coût du câble u–v."],
                ["if v not in visited and weight < min_weight:", "Deux tests joints par and. Le second n’est évalué que si le premier est vrai."],
                ["min_weight = weight", "Abaisse la barre pour les arêtes suivantes."],
                ["min_edge = (u, v, weight)", "Garde l’arête elle-même, car le coût seul ne dit pas quel câble poser."],
            ],
            "loop": "La boucle intérieure fait un tour par câble de u. Au tour k, les deux boucles examinent ensemble tous les câbles qui touchent les k sommets reliés.",
            "conditions": "« v not in visited » écarte les arêtes dont les deux extrémités sont dans l’arbre, car elles créeraient un cycle. « weight < min_weight » garde l’arête la moins chère. Comme l’inégalité < est stricte, la première arête rencontrée l’emporte à coût égal.",
            "structures": "Lit les listes d’adjacence de graph et parcourt la liste visited.",
            "math": "Propriété de la coupe : quelle que soit la façon de séparer les sommets en deux parties, une arête de coût minimal entre ces parties appartient à un arbre couvrant de poids minimal. Ici, les deux parties sont « dans l’arbre » et « pas encore ».",
            "visual": "L’arête examinée devient jaune. La meilleure jusqu’ici garde un contour jaune. Les arêtes dont les deux extrémités sont dans l’arbre deviennent rouges.",
        },
    },
    {
        "id": "guard", "title": "S’arrêter si plus rien n’est accessible",
        "first": "if min_edge is None:", "last": "break",
        "quick": {
            "does": "Vérifie que le parcours a trouvé une arête.",
            "why": "Sur un graphe non connexe, il arrive un moment où aucune arête ne sort de l’arbre. Sans ce test, la ligne suivante provoquerait une erreur.",
            "uses": "min_edge.",
            "changes": "Rien si une arête a été trouvée. Sinon, break quitte la boucle while.",
        },
        "detail": {
            "steps": [
                ["if min_edge is None:", "Vrai seulement si toutes les arêtes des sommets reliés ramènent dans l’arbre."],
                ["break", "Termine la boucle while. La fonction renvoie alors les arêtes trouvées jusque-là."],
            ],
            "loop": "break quitte aussitôt la boucle while qui l’entoure.",
            "conditions": "Sur un graphe connexe, ce test est toujours faux.",
            "structures": "Aucune n’est modifiée.",
            "math": "Si aucune arête ne traverse la coupe, le graphe n’est pas connexe et n’a pas d’arbre couvrant. Le résultat ne couvre que la composante connexe du sommet de départ.",
            "visual": "Sur un graphe connexe, c’est le moment où le choix devient définitif : la meilleure arête se détache des autres candidates.",
        },
    },
    {
        "id": "grow", "title": "Agrandir l’arbre",
        "first": "u, v, weight = min_edge", "last": "total_cost += weight",
        "quick": {
            "does": "Ajoute le câble choisi et l’installation qu’il atteint, puis met le coût à jour.",
            "why": "C’est le seul endroit où l’arbre change. Il reçoit un sommet et une arête à la fois, et demeure donc un arbre.",
            "uses": "min_edge, visited, mst et total_cost.",
            "changes": "visited et mst reçoivent chacun un élément, et total_cost augmente de weight.",
        },
        "detail": {
            "steps": [
                ["u, v, weight = min_edge", "Décompose le tuple en trois noms. v est le nouveau sommet, puisque seul u venait de visited."],
                ["visited.append(v)", "Désormais, v compte comme relié. Ses propres câbles seront donc examinés au tour suivant."],
                ["mst.append(min_edge)", "Enregistre l’arête choisie."],
                ["total_cost += weight", "Ajoute son coût au total."],
            ],
            "loop": "S’exécute une fois par tour.",
            "conditions": "Aucune. Le choix est déjà fait.",
            "structures": "Deux ajouts en fin de liste, chacun en temps constant.",
            "math": "Ajouter une arête vers un nouveau sommet ne peut pas créer de cycle et garde le graphe connexe. Un arbre à k sommets devient donc un arbre à k + 1 sommets.",
            "visual": "L’arête devient verte et le nouveau sommet est mis en évidence. Le total augmente.",
        },
    },
    {
        "id": "result", "title": "Renvoyer l’arbre",
        "first": "return mst, total_cost", "last": "return mst, total_cost",
        "quick": {
            "does": "Renvoie la liste des arêtes choisies et leur coût total.",
            "why": "Le programme appelant a besoin des deux : quels câbles poser, et combien ils coûtent ensemble.",
            "uses": "mst et total_cost.",
            "changes": "Rien. La fonction se termine.",
        },
        "detail": {
            "steps": [["return mst, total_cost", "Renvoie un couple. Sur un graphe connexe, mst contient n − 1 arêtes."]],
            "loop": "Aucune.", "conditions": "Aucune.", "structures": "Aucune n’est modifiée.",
            "math": "Chaque arête était sûre au moment de son ajout, donc le résultat est un arbre couvrant de poids minimal.",
            "visual": "Seules les arêtes vertes comptent désormais. Elles relient toutes les installations au coût le plus bas possible.",
        },
    },
]


def _look(c):
    u, v, w = c.main.get("u"), c.main.get("v"), c.main.get("weight")
    return u, v, w


def scan(c):
    u, v, w = _look(c)
    reached, cheaper = c.part(0), c.part(1)
    edge = c.edge(u, v)
    if reached is False:
        if c.graph.edge_id(u, v) in c.state["tree"]:
            return f"{c.name(v, 'Le')} est déjà relié, justement par le câble {edge}. On passe.", None
        return f"{c.name(v, 'Le')} est déjà relié. Ajouter aussi {edge} créerait un cycle, donc cette arête est exclue.", None
    if c.rec["cond"]["value"]:
        old = c.side(1, 1)
        if old == "∞":
            return f"{c.name(v, 'Le')} n’est pas encore relié, et {edge} est la première arête utilisable de ce tour. C’est la meilleure jusqu’ici, avec un coût de {w}.", None
        return f"{c.name(v, 'Le')} n’est pas encore relié et {w} est inférieur à {old}, donc {edge} remplace la meilleure arête précédente.", None
    return f"{c.name(v, 'Le')} pourrait être atteint pour {w}, mais la meilleure arête jusqu’ici coûte {c.side(1, 1)}. Rien ne change.", None
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5


def chosen(c):
    if c.rec["cond"]["value"]:
<<<<<<< HEAD
        return "Aucune arête ne sort de l’arbre : le graphe n’est pas connexe.", "choose"
    return f"{c.name(c.main['sommet'], 'Le')} est le moins cher à relier, avec un coût de {c.main['minimum']}.", "choose"


LINES = {
    "v = [dep]": lambda c: (f"On part {c.name(c.main['dep'], 'du')}.", "start"),
    "while len(v) < n:": lambda c: (f"{len(c.main['v'])} sommet(s) sur {c.main['n']} dans l’arbre.", "round" if c.rec["cond"]["value"] else None),
    "minimum = float('inf')": lambda c: ("Le minimum repart de l’infini.", None),
    "sommet = None": lambda c: ("Aucun sommet n’est encore choisi pour ce tour.", None),
    "for i in range(len(g)):": lambda c: (("Toutes les arêtes ont été examinées.", None) if c.rec.get("loop") == "end" else (f"Arête suivante : {c.edge(*current(c)[:2])}, de coût {current(c)[2]}.", None)),
    "if g[i][2] < minimum and g[i][0] not in v and g[i][1] in v:": test,
    "elif g[i][2] < minimum and g[i][1] not in v and g[i][0] in v:": test,
    "minimum = g[i][2]": lambda c: (f"Nouveau minimum : {c.main['minimum']}.", None),
    "sommet = g[i][0]": lambda c: (f"On retient {c.name(c.main['sommet'])}.", None),
    "sommet = g[i][1]": lambda c: (f"On retient {c.name(c.main['sommet'])}.", None),
    "if sommet is None:": chosen,
    "break": lambda c: ("On quitte la boucle : le reste du graphe est inaccessible.", None),
    "v.append(sommet)": lambda c: (f"{c.name(c.main['sommet'], 'Le')} entre dans l’arbre. Coût total : {c.state['total']}.", "select"),
    "return v": lambda c: (f"Résultat : {len(c.main['v'])} sommets, coût total de l’arbre {c.state['total']}.", "end"),
=======
        return "Aucun câble ne sort de l’arbre. Les installations restantes sont inaccessibles, donc ce graphe n’a pas d’arbre couvrant.", "choose"
    u, v, w = c.main["min_edge"]
    others = len(c.state["frontier"])
    many = f"Parmi les {others} arêtes candidates, {c.edge(u, v)} est la moins chère, avec un coût de {w}" if others > 1 else f"{c.edge(u, v)}, de coût {w}, est la seule candidate qui reste"
    return f"{many}. L’arête la moins chère qui sort de l’arbre peut toujours être ajoutée sans risque.", "choose"


def rounds(c):
    k, n = len(c.main["visited"]), len(c.graph.vertices)
    if c.rec["cond"]["value"]:
        f = len(c.state["frontier"])
        done = f"{k} installations sur {n} sont reliées" if k > 1 else f"1 installation sur {n} est reliée"
        out = f"{f} arêtes sortent de l’arbre : ce sont les candidates." if f > 1 else \
            "1 arête sort de l’arbre : c’est la seule candidate." if f else "Aucune arête ne sort de l’arbre."
        return f"{done}, il faut donc un tour de plus. {out}", "round"
    return f"Les {n} installations sont reliées. La boucle se termine avec {len(c.main['mst'])} arêtes, une de moins que le nombre de sommets.", None


def outer(c):
    if c.rec.get("loop") == "end":
        return "Toutes les installations reliées ont été examinées. Le parcours est terminé.", None
    return f"On examine les câbles {c.name(c.main['u'], 'du')}, déjà relié.", None


def inner(c):
    if c.rec.get("loop") == "end":
        return f"Il n’y a plus de câble à examiner pour {c.name(c.main['u'])}.", None
    u, v, w = _look(c)
    return f"Câble suivant : {c.edge(u, v)}, de coût {w}, vers {c.name(v)}.", None


def total(c):
    before = c.before("total_cost")
    u, v, w = _look(c)
    left = len(c.graph.vertices) - len(c.main["visited"])
    tail = f"Il reste {left} installation{'s' if left > 1 else ''} à relier." if left else "Toutes les installations sont maintenant reliées."
    return f"{c.edge(u, v)} fait partie de l’arbre et {c.name(v)} est relié. Le coût passe de {before} à {c.main['total_cost']}. {tail}", "select"


def count(c):
    n = len(c.main["mst"])
    return f"{n} arêtes" if n > 1 else f"{n} arête"


LINES = {
    "visited = [start]": lambda c: (f"On part {c.name(c.main['start'], 'du')}. Pour l’instant, c’est la seule installation reliée.", None),
    "mst = []": lambda c: ("Aucun câble n’a encore été choisi.", None),
    "total_cost = 0": lambda c: (f"Le coût commence à 0. L’arbre se réduit {c.name(c.main['start'], 'au')}.", "start"),
    "while len(visited) < len(graph):": rounds,
    'min_weight = float("inf")': lambda c: ("Le meilleur coût repart de l’infini, donc le premier câble utilisable de ce tour fera mieux.", None),
    "min_edge = None": lambda c: ("Aucune arête n’a encore été trouvée dans ce tour.", None),
    "for u in visited:": outer,
    "for v, weight in graph[u]:": inner,
    "if v not in visited and weight < min_weight:": scan,
    "min_weight = weight": lambda c: (f"On mémorise le nouveau coût le plus bas, {c.main['min_weight']}.", None),
    "min_edge = (u, v, weight)": lambda c: (f"On mémorise aussi le câble correspondant : {c.edge(c.main['u'], c.main['v'])}.", None),
    "if min_edge is None:": chosen,
    "break": lambda c: ("On quitte la boucle plus tôt. Seule une partie du graphe a pu être reliée.", None),
    "u, v, weight = min_edge": lambda c: (f"On décompose l’arête choisie. La nouvelle installation est {c.name(c.main['v'])}.", None),
    "visited.append(v)": lambda c: (f"{c.name(c.main['v'], 'Le')} entre dans l’arbre. Ses propres câbles seront candidats au tour suivant.", None),
    "mst.append(min_edge)": lambda c: (f"On enregistre {c.edge(c.main['u'], c.main['v'])} comme arête numéro {len(c.main['mst'])} de l’arbre.", None),
    "total_cost += weight": total,
    "return mst, total_cost": lambda c: (f"Résultat : {count(c)} pour un coût total de {c.main['total_cost']}.", "end"),
>>>>>>> 0f4734fcef84a25f519a4869ca86900340b9cde5
}
