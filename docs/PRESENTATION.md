# L'exposé, 15 minutes

Appuyez sur **Présenter**, en haut à droite. L'en-tête devient la liste des neuf parties de l'exposé. Chaque partie prépare sa propre vue : vous pouvez donc aller à n'importe laquelle à tout moment, aussi en arrière.

| Touche | Effet |
| --- | --- |
| Page suivante, Page précédente | partie suivante et partie précédente (les télécommandes de présentation envoient ces touches) |
| Flèches droite et gauche, espace | avancer, reculer et lancer les simulations |
| N | afficher ou masquer les notes de l'orateur |

Le chronomètre devient jaune quand vous avez du retard. Cliquez dessus pour repartir de 0:00.

## Avant l'exposé

1. Lancez `python run.py`, ouvrez la page et parcourez une fois les neuf parties. Le modèle 3D reste ensuite en mémoire.
2. Utilisez Chrome ou Edge avec l'accélération matérielle activée. L'application a été testée dans Chrome. Branchez l'ordinateur sur le secteur.
3. Sur un projecteur Full HD, réglez le zoom du navigateur sur 125 % (Ctrl et +), pour que le code soit lisible du dernier rang.
4. Toutes les parties utilisent des exécutions enregistrées. Elles n'ont donc pas besoin d'Internet.

## Les neuf parties

**1. Problème (1:30).** Voici l'aéroport international Mohammed V de Casablanca. Imaginez que huit installations aient besoin d'une dorsale en fibre optique. Chaque câble possible a un coût. Quels câbles relient tout pour le coût total le plus bas ? L'aéroport est réel, le réseau est inventé.

**2. Aéroport (1:00).** Les repères bleus indiquent un emplacement visible sur les cartes publiques, les violets sont inventés. Sélectionnez le terminal ou le centre radar pour afficher les détails.

**3. Graphe (1:30).** La caméra s'élève et les bâtiments disparaissent. Le problème n'a besoin que de deux choses : quelles installations existent, et quelles paires on peut relier. Les installations sont les sommets, les câbles sont les arêtes, les coûts sont les poids. 8 sommets, 14 arêtes, graphe non orienté et connexe.

**4. Objectif (2:00).** Un arbre couvrant relie tous les sommets avec n − 1 arêtes et sans cycle. Ce graphe en a 1 040, de coût 45 à 81. Laissez le public choisir des arêtes et comparez le résultat avec le graphique. Expliquez la propriété de la coupe : quand on sépare les sommets en deux parties, l'arête la moins chère entre elles est toujours un choix sûr.

**5. Prim (2:00).** Appuyez sur Lecture. Un seul arbre grandit à partir du terminal principal : 3, 2, 6, 8, 9, 5, 12. Faites remarquer que le 2 vient après le 3, car Prim ne voit que les arêtes qu'il peut atteindre. Total : 45.

**6. Kruskal (2:00).** Appuyez sur Lecture. Les arêtes arrivent dans l'ordre du tri. Retenues : 2, 3, 5, 6, 8, 9, 12. Rejetées : 4, 7, 10, 11, car leurs deux extrémités ont déjà la même couleur. Total : encore 45.

**7. Code (2:30).** L'écran s'ouvre sur la première arête que Kruskal rejette, T–C. Utilisez la flèche droite. Montrez la ligne active, l'appel de `find`, les deux racines et la condition qui vaut False. S'il reste du temps, ouvrez « Explication détaillée ».

**8. Comparaison (1:30).** Appuyez sur Lecture et laissez avancer les deux. Même arbre, ordre différent. Faites défiler jusqu'au tableau et aux courbes. Avec des coûts égaux, les deux algorithmes peuvent renvoyer des arbres différents de même coût total.

**9. Limites (1:00).** Cliquez sur un câble : le réseau est coupé en deux. Ajoutez les deux câbles de secours : 74 au lieu de 45, mais n'importe quel câble peut maintenant tomber en panne. Un arbre couvrant de poids minimal est la dorsale la moins chère, pas un réseau complet.

## Questions possibles

**L'arbre couvrant de poids minimal est-il unique ?** Oui, si tous les coûts sont différents. Avec des coûts égaux, il peut y en avoir plusieurs, tous de même coût total.

**Pourquoi le choix glouton fonctionne-t-il ?** Séparez les sommets en deux parties. Un arbre couvrant de poids minimal contient une arête de coût minimal entre ces parties : si un arbre ne la contient pas, on peut l'échanger contre une autre arête qui traverse la coupe, sans augmenter le coût.

**Quelle est la complexité ?** Kruskal : O(E log E), à cause du tri. Prim : O(E log V) avec une file de priorité, O(V²) avec un tableau. Le fichier `prim.py` provisoire parcourt toutes les arêtes à chaque tour, O(V · E). Vérifiez cette réponse quand votre propre fichier sera en place.

**Combien coûte Union-Find ?** Un temps presque constant par opération, avec la compression de chemin et l'union par rang. La borne exacte est O(α(V)), et α(V) reste inférieur à 5 pour toute taille rencontrée en pratique.

**Que se passe-t-il si le graphe n'est pas connexe ?** Prim s'arrête dans sa composante. Kruskal renvoie une forêt couvrante de poids minimal. Montrez l'exemple « Graphe non connexe » dans le simulateur.

**L'arbre donne-t-il aussi la chaîne la moins chère entre deux endroits ?** Non. T et C sont reliés en passant par S pour 5, alors que le câble direct coûte 4. C'est le problème du plus court chemin, que résout l'algorithme de Dijkstra.

**Pourquoi écrire G = (V, E) ?** V vient de l'anglais *vertices* (sommets) et E de *edges* (arêtes). Certains cours en français écrivent G = (S, A) ou G = (X, E). Le sens est le même.

**L'affichage du code est-il réel ?** Oui. Python signale chaque ligne exécutée pendant que le fichier tourne. L'interface ne fait que rejouer l'enregistrement.

## Vocabulaire

| Français | Anglais |
| --- | --- |
| arbre couvrant de poids minimal (ACM) | minimum spanning tree (MST) |
| sommet, arête, poids | vertex, edge, weight |
| graphe pondéré, non orienté, connexe | weighted, undirected, connected graph |
| chaîne, cycle | path, cycle |
| composante connexe | connected component |
| forêt couvrante de poids minimal | minimum spanning forest |
| propriété de la coupe, propriété du cycle | cut property, cycle property |
| algorithme glouton | greedy algorithm |
| compression de chemin, union par rang | path compression, union by rank |
| file de priorité | priority queue |
| liste, matrice d'adjacence | adjacency list, adjacency matrix |
| dorsale en fibre optique | fibre-optic backbone |
