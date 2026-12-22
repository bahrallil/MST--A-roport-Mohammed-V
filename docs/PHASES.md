# Les treize phases

Ce qui a été fait à chaque phase du cahier des charges, pourquoi, et dans quels fichiers. L'application est restée utilisable après chaque phase.

## 1. Recherche sur l'aéroport

**Quoi.** Les pistes, les voies de circulation, les terminaux et d'autres bâtiments publics ont été recherchés dans la publication aéronautique officielle et sur des cartes publiques. Trois des huit installations n'ont pas d'emplacement public et sont signalées comme inventées.
**Pourquoi.** Le modèle ne doit pas affirmer plus que les sources.
**Fichiers.** `docs/AIRPORT_SOURCES.md`, `frontend/src/airport/facilities.ts`.

## 2. Architecture et design

**Quoi.** Python exécute les algorithmes et renvoie une liste d'étapes. L'interface rejoue cette liste. L'apparence suit les panneaux d'aéroport : une plaque jaune est l'arête examinée, une rouge signifie « entrée interdite », car l'arête créerait un cycle, le noir et jaune signifie « vous êtes ici », le vert est dans l'arbre.
**Pourquoi.** Une seule source de vérité pour l'algorithme, et des états qui se distinguent par la forme et le contraste autant que par la couleur.
**Fichiers.** `README.md`, `frontend/src/styles.css`, `frontend/src/graph/look.ts`, `frontend/src/graph/Plates.tsx`.

## 3. L'aéroport en 3D

**Quoi.** Le terrain, les pistes avec leur marquage, 101 bâtiments simplifiés, trois terminaux détaillés, des avions au sol, la lumière et la brume.
**Pourquoi.** Le public doit reconnaître le lieu avant qu'il devienne abstrait.
**Fichiers.** `frontend/src/airport/scene.ts`, `mesher.ts`, `materials.ts`, `Stage.tsx`, `frontend/public/airport`.

## 4. Zoom et caméra

**Quoi.** Un seul nombre entre 0 et 1 déplace la caméra de l'aéroport entier jusqu'au graphe. La molette, le curseur, les boutons et l'exposé modifient tous ce même nombre. Faire glisser tourne la vue, un clic vole vers un bâtiment, et un bouton ramène toujours à la vue d'ensemble.
**Pourquoi.** Un mouvement continu montre que le graphe est l'aéroport, vu autrement.
**Fichiers.** `frontend/src/airport/rig.ts`, `AirportPage.tsx`.

## 5. Des installations au graphe

**Quoi.** Les bâtiments s'aplatissent et s'effacent, les repères deviennent des sommets, les câbles et les coûts apparaissent. Les sommets gardent leur position quand le simulateur s'ouvre.
**Fichiers.** `frontend/src/airport/Stage.tsx`, `materials.ts`, `frontend/src/graph/GraphView.tsx`.

## 6. Éditeur de graphes

**Quoi.** Ajouter, déplacer, renommer et supprimer des sommets, ajouter et supprimer des arêtes, changer les coûts, annuler, graphes aléatoires, exemples, liste et matrice d'adjacence, propriétés du graphe en direct, et l'arbre couvrant de poids minimal après chaque modification.
**Fichiers.** `frontend/src/lab/LabPage.tsx`, `frontend/src/graph/analyze.ts`.

## 7. Les fichiers Python

**Quoi.** `prim.py` et `kruskal.py`, avec un adaptateur qui fait le lien entre leurs noms de variables et le graphe. Ce sont des fichiers provisoires, en attendant les fichiers d'origine.
**Fichiers.** `backend/algorithms`, `backend/engine/adapters.py`, `backend/main.py`.

## 8. Enregistrement de l'exécution

**Quoi.** Un traceur note chaque ligne exécutée, chaque tour de boucle, chaque condition avec les valeurs des deux côtés, chaque changement de variable, chaque appel et chaque retour de fonction.
**Pourquoi.** La ligne affichée doit être celle que Python exécute réellement.
**Fichiers.** `backend/engine/tracer.py`, `runner.py`, `tools/record.py`.

## 9. Simulation synchronisée

**Quoi.** Le graphe, le code, les variables et l'explication montrent la même étape. Lecture, pause, étape suivante, étape précédente, retour au début, vitesse, position, et deux niveaux de détail : décisions ou ligne par ligne.
**Fichiers.** `frontend/src/simulator`, `frontend/src/app/player.ts`, `frontend/src/engine/replay.ts`.

## 10. Vue microscopique

**Quoi.** Chaque condition avec ses valeurs et son résultat, chaque variable avec sa valeur précédente, et une explication courte et une détaillée pour chaque section du code.
**Fichiers.** `frontend/src/simulator/Condition.tsx`, `Variables.tsx`, `Docs.tsx`, `backend/engine/notes_prim.py`, `notes_kruskal.py`.

## 11. Cours

**Quoi.** Les douze sujets du cahier des charges et un treizième sur les usages et les limites, chacun avec une figure à manipuler.
**Fichiers.** `frontend/src/learn`.

## 12. Comparaison et compléments

**Quoi.** Les deux algorithmes côte à côte sur le même graphe ou sur deux graphes différents, un tableau, des courbes mesurées, « Prévoir l'arête suivante », un quiz et le mode présentation.
**Fichiers.** `frontend/src/compare`, `frontend/src/challenge`, `frontend/src/present`.

## 13. Tests

**Quoi.** Des tests automatiques pour les résultats, les numéros de ligne, les conditions et les variables. Les mêmes fichiers ont été exécutés avec Python 3.10, 3.12, 3.13 et 3.14 et dans le navigateur, avec les mêmes étapes à chaque fois. Toutes les pages ont été vérifiées à la taille d'un projecteur, d'un ordinateur portable et d'un téléphone.
**Fichiers.** `backend/tests`.

## Version française

**Quoi.** Toute l'interface, les explications du code, les graphes d'exemple et ces documents ont été traduits avec un glossaire validé. Les Services de secours ont pris la lettre S. Les noms ont été replacés autour des sommets, car les noms français sont plus longs. Le code Python et ses noms de variables n'ont pas changé.
**Fichiers.** Tous les textes de `frontend/src`, `backend/engine/notes_prim.py`, `notes_kruskal.py`, `runner.py`, `data/graphs.json`, `frontend/src/graph/sides.ts`.
