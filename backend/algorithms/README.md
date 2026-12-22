# Vos propres prim.py et kruskal.py

Les fichiers de ce dossier sont provisoires, car les implémentations d'origine n'étaient pas disponibles quand l'application a été construite. Ils portent la mention `FICHIER PROVISOIRE`, et l'interface affiche cette étiquette tant que ces mots sont dans le fichier.

## Les remplacer

1. Enregistrez vos fichiers ici sous les noms `prim.py` et `kruskal.py`.
2. Ouvrez `backend/engine/adapters.py`. Donnez à `entry` le nom de votre fonction et à `NAMES` les noms de vos variables.

   | Prim | Signification |
   | --- | --- |
   | `visited` | les sommets de l'arbre, une liste ou un ensemble |
   | `tree` | les arêtes retenues, une liste de `(u, v, weight)` |
   | `best` | la meilleure arête du tour en cours, si votre code en garde une |
   | `total` | le coût cumulé |
   | `u`, `v` | les variables de boucle qui désignent l'arête examinée |

   | Kruskal | Signification |
   | --- | --- |
   | `tree`, `total`, `u`, `v` | comme ci-dessus |
   | `parent` | le dictionnaire d'Union-Find. Pour l'attribut d'un objet, écrivez par exemple `"uf.parent"` |

3. Vérifiez les données d'entrée. La fonction de `prim.py` reçoit un dictionnaire de listes d'adjacence et le sommet de départ, `{"T": [("S", 3), ("C", 4)], ...}, "T"`. Celle de `kruskal.py` reçoit une liste de sommets et une liste d'arêtes, `["T", "C", ...], [("T", "S", 3), ...]`. Si les vôtres attendent autre chose, modifiez `args`. Si votre code est une classe, créez l'objet dans `prepare`. L'avant-dernier test de `backend/tests/test_engine.py` montre un exemple avec deux classes.
4. Lancez

   ```
   pip install -r requirements-dev.txt
   python tools/record.py
   python -m pytest backend
   ```

5. Relancez `python run.py`.

## Ce qui fonctionne tout de suite, et ce qui demande un nouveau texte

La ligne active, les conditions, les variables et le graphe viennent du programme en cours d'exécution. Ils s'adaptent donc automatiquement à votre fichier.

Les explications rédigées de `backend/engine/notes_prim.py` et `notes_kruskal.py` appartiennent à des lignes de code précises. Elles sont retrouvées par le texte de la ligne, jamais par son numéro. Une ligne sans texte correspondant reçoit une phrase simple comme « Nouvelles valeurs : total_cost = 5 » plutôt qu'une phrase fausse. Ajoutez vos propres entrées à `SECTIONS` et à `LINES` pour les compléter.

La leçon sur Union-Find lit les variables `parent` et `rank` de la fonction `kruskal`.
