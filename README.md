# MST Explorer

Une application web interactive sur les arbres couvrants de poids minimal. Un modèle 3D de l'aéroport international Mohammed V de Casablanca se transforme en graphe pondéré, et les fichiers Python `prim.py` et `kruskal.py` s'exécutent dessus, ligne par ligne.

L'aéroport est modélisé d'après des cartes publiques. Le réseau de fibre optique, ses coûts et trois des huit installations sont inventés pour l'exercice. `docs/AIRPORT_SOURCES.md` précise ce qui est réel et ce qui est inventé.

## Démarrer

Il faut Python 3.10 ou une version plus récente.

```
pip install -r requirements.txt
python run.py
```

Le navigateur ouvre http://localhost:8000. Rien d'autre n'est nécessaire : l'interface est déjà construite et fonctionne sans connexion Internet.

## Contenu

| Page | Rôle |
| --- | --- |
| Aéroport | Le modèle 3D avec quatre niveaux : aéroport, installations, abstraction, graphe |
| Cours | Treize courtes leçons, chacune avec une figure à manipuler |
| Éditeur de graphes | Dessiner son propre graphe, déplacer les sommets, changer les coûts, voir la liste et la matrice d'adjacence |
| Simulateur | Le graphe, le code, les variables et l'explication du même instant, côte à côte |
| Comparaison | Prim et Kruskal l'un à côté de l'autre, avec les mesures et la complexité |
| Défi | Prévoir l'arête suivante, et un quiz de douze questions |
| Présenter | Neuf étapes pour un exposé de 15 minutes, avec chronomètre et notes de l'orateur |

## Utiliser vos propres prim.py et kruskal.py

Les deux fichiers de `backend/algorithms` sont provisoires, et l'application l'indique. `backend/algorithms/README.md` explique comment les remplacer.

## Comment fonctionne l'affichage du code

1. `backend/engine/tracer.py` exécute le fichier Python sous `sys.settrace`, la fonction qu'utilisent les débogueurs. Python signale lui-même chaque ligne avant de l'exécuter. Les tests de toutes les instructions `if` et `while` passent par une sonde qui note la valeur et la transmet sans la modifier.
2. `backend/engine/adapters.py` traduit les variables locales en image : quelles arêtes sont dans l'arbre, laquelle est en cours d'examen.
3. Le résultat est une liste d'étapes en JSON. L'interface ne fait que la rejouer. Il n'existe pas de seconde version des algorithmes en JavaScript.

Les traces d'exécution viennent de trois endroits. Celles des graphes d'exemple sont enregistrées, donc l'exposé ne dépend pas d'un serveur. Les graphes que vous dessinez sont envoyés au serveur Python. Sans serveur, les mêmes fichiers Python s'exécutent dans le navigateur avec Pyodide.

## Dossiers

```
backend/algorithms   prim.py et kruskal.py
backend/engine       traceur, adaptateur et explications rédigées
backend/main.py      serveur web (FastAPI)
backend/tests        tests automatiques
data/graphs.json     les graphes d'exemple
frontend/src         interface (React, TypeScript, Tailwind, Three.js, Cytoscape.js)
tools/record.py      enregistre à nouveau les graphes d'exemple
tools/static_site.py crée une copie pour un hébergeur web sans Python
web                  l'interface construite
docs                 phases, sources, texte de l'exposé
```

Les commentaires du code source sont restés en anglais.

## Modifier quelque chose

| Vous modifiez | Lancez ensuite |
| --- | --- |
| `prim.py`, `kruskal.py`, les explications ou `data/graphs.json` | une seule fois `pip install -r requirements-dev.txt`, puis `python tools/record.py` |
| un fichier de `frontend/src` | une seule fois `npm install`, puis `npm run build`, les deux dans le dossier `frontend` (Node 20 ou plus récent) |

Pour tout vérifier : `python -m pytest backend`. Les tests comparent les deux fichiers à la bibliothèque NetworkX sur 150 graphes aléatoires. Ils vérifient chaque numéro de ligne et chaque condition enregistrés par rapport au code source. Ils confirment aussi que 45 est le coût le plus bas parmi les 1 040 arbres couvrants du graphe de l'aéroport.

## Crédits

Contours des bâtiments, routes et champs : © les contributeurs d'OpenStreetMap, Open Database License. Données des pistes : AIP Maroc, publié par l'ONDA. Polices : B612 et Overpass, SIL Open Font License. Bibliothèques : React, Three.js, React Three Fiber, Cytoscape.js, Zustand, Motion, Tailwind CSS et FastAPI (licence MIT), Pyodide (Mozilla Public License 2.0). C'est un projet étudiant, sans aucun lien avec l'aéroport ni avec l'ONDA.
