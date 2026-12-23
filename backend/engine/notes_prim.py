"""Explications du fichier prim.py .

Elles sont retrouvées par le texte exact d'une ligne de code. Une explication
ne peut donc jamais désigner une ligne qui n'existe pas. Les lignes sans
explication reçoivent une phrase construite avec ce que Python a signalé.
"""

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


def chosen(c):
    if c.rec["cond"]["value"]:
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
}
