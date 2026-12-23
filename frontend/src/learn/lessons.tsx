import type { ComponentType, ReactNode } from 'react'
import { ConnectedFigure, CycleFigure, DegreeFigure, GraphFigure, GrowthFigure, LimitFigure, MinimumFigure, RunFigure, SpanningFigure, TreeFigure, UnionFigure, WeightFigure } from './figures'

export interface Lesson { id: string; short: string; title: string; text: ReactNode; point: ReactNode; Figure: ComponentType }

const Sum = () => <span className="whitespace-nowrap">Σ deg(v) = 2 · |E|</span>

export const LESSONS: Lesson[] = [
  { id: 'graph', short: 'Graphe', title: 'Qu’est-ce qu’un graphe ?', Figure: GraphFigure,
    text: <><p>Un graphe indique quels éléments sont en relation. Il est formé d’un ensemble V de sommets, qui sont les éléments, et d’un ensemble E d’arêtes. Chaque arête est une paire de sommets. On note G = (V, E), d’après l’anglais <i lang="en">vertices</i> et <i lang="en">edges</i>. Certains cours écrivent G = (S, A).</p>
      <p>À l’aéroport, les sommets sont les installations. Une arête entre deux d’entre elles signifie qu’on pourrait y poser un câble.</p>
      <p>Le dessin n’est qu’une image du graphe. Faites glisser un sommet : l’image change, mais pas le graphe, car les mêmes paires restent reliées.</p></>,
    point: 'Dans un dessin, les positions et les longueurs ne signifient rien. Seules les paires comptent.' },
  { id: 'vertices', short: 'Sommets et arêtes', title: 'Sommets, arêtes et degrés', Figure: DegreeFigure,
    text: <><p>Deux sommets sont adjacents, ou voisins, si une arête les relie. Le degré d’un sommet est le nombre d’arêtes qui y aboutissent.</p>
      <p>Quand on additionne tous les degrés, chaque arête est comptée deux fois, une fois à chaque extrémité. C’est le lemme des poignées de mains : <Sum />.</p>
      <p>Ici, les arêtes ne sont pas orientées : un câble de T à S est aussi un câble de S à T.</p></>,
    point: 'Un programme enregistre ces voisins dans des listes d’adjacence. Prim lit exactement cette structure.' },
  { id: 'weights', short: 'Graphe pondéré', title: 'Qu’est-ce qu’un graphe pondéré ?', Figure: WeightFigure,
    text: <><p>Dans un graphe pondéré, chaque arête porte un nombre, son poids. Formellement, c’est une fonction w (de l’anglais <i lang="en">weight</i>) qui associe un nombre réel w(e) à chaque arête e.</p>
      <p>Le sens de ce nombre dépend de la question : distance, temps, risque ou, ici, coût de pose d’un câble.</p>
      <p>Le poids d’un ensemble d’arêtes est la somme de leurs poids. Cliquez sur quelques coûts du graphe pour les additionner.</p></>,
    point: 'Le but de tout ce projet : relier tous les sommets avec un ensemble d’arêtes dont la somme est la plus petite possible.' },
  { id: 'connected', short: 'Graphe connexe', title: 'Qu’est-ce qu’un graphe connexe ?', Figure: ConnectedFigure,
    text: <><p>Un graphe est connexe si, en suivant des arêtes, on peut aller de n’importe quel sommet à n’importe quel autre. Sinon, il se divise en plusieurs parties, appelées composantes connexes.</p>
      <p>Au départ, les trois câbles du centre radar sont coupés, donc il est isolé. Cliquez sur un câble pour le couper ou pour le rétablir.</p>
      <p>Les sommets d’une même composante ont la même couleur.</p></>,
    point: 'Un arbre couvrant existe si et seulement si le graphe est connexe.' },
  { id: 'cycle', short: 'Cycle', title: 'Qu’est-ce qu’un cycle ?', Figure: CycleFigure,
    text: <><p>Une chaîne est une suite d’arêtes qui mène d’un sommet à un autre. Un cycle est une chaîne qui revient à son point de départ sans utiliser deux fois la même arête ni passer deux fois par un autre sommet.</p>
      <p>Pour un réseau de coût minimal, un cycle est du gaspillage. Si l’on retire l’une de ses arêtes, rien n’est déconnecté, car les autres arêtes du cycle relient encore ses deux extrémités.</p></>,
    point: <>Propriété du cycle : si une arête d’un cycle est plus chère que toutes les autres arêtes de ce cycle, elle n’appartient à aucun arbre couvrant de poids minimal.</> },
  { id: 'tree', short: 'Arbre', title: 'Qu’est-ce qu’un arbre ?', Figure: TreeFigure,
    text: <><p>Un arbre est un graphe connexe sans cycle. Il a juste assez d’arêtes, ni trop ni trop peu :</p>
      <ul className="list-disc space-y-1 pl-5"><li>un arbre à n sommets a n − 1 arêtes</li><li>entre deux sommets quelconques, il existe exactement une chaîne</li><li>retirer n’importe quelle arête le déconnecte</li><li>ajouter n’importe quelle arête crée exactement un cycle</li></ul>
      <p>Essayez les deux dernières propriétés sur le dessin.</p></>,
    point: 'Pour un graphe connexe à n sommets, « sans cycle » et « n − 1 arêtes » veulent dire la même chose.' },
  { id: 'spanning', short: 'Arbre couvrant', title: 'Qu’est-ce qu’un arbre couvrant ?', Figure: SpanningFigure,
    text: <><p>Un arbre couvrant d’un graphe G est un arbre qui contient tous les sommets de G et n’utilise que des arêtes de G. C’est une dorsale : le plus petit nombre de câbles qui relie encore tout le monde.</p>
      <p>En général, un graphe en a beaucoup. Le graphe de l’aéroport a 14 arêtes, et ses 8 sommets en demandent 7. Parmi toutes les façons de choisir 7 arêtes, 1 040 donnent un arbre couvrant. Tous relient l’aéroport, mais ils n’ont pas tous le même coût.</p></>,
    point: 'Chaque arbre couvrant de ce graphe a 7 arêtes. Seul le coût total change.' },
  { id: 'minimum', short: 'Poids minimal (ACM)', title: 'Qu’est-ce qu’un arbre couvrant de poids minimal ?', Figure: MinimumFigure,
    text: <><p>Un arbre couvrant de poids minimal (ACM, en anglais MST pour <i lang="en">minimum spanning tree</i>) est un arbre couvrant dont le poids total est le plus petit possible. Construisez-en un : cliquez sur des arêtes jusqu’à ce que toutes les installations soient reliées sans cycle, puis comparez avec le graphique.</p>
      <p>Ici, on peut vérifier les 1 040 arbres, mais ce nombre explose : un graphe à 20 sommets dont toutes les paires sont reliées a 20<sup>18</sup> arbres couvrants. Il faut une meilleure idée.</p>
      <p><b className="text-ink">Propriété de la coupe.</b> Séparez les sommets en deux parties, comme vous voulez. Une arête de coût minimal entre ces deux parties appartient toujours à un arbre couvrant de poids minimal. Prendre l’arête la moins chère, le choix glouton, est donc sans risque. Prim et Kruskal ne diffèrent que par la coupe qu’ils considèrent.</p></>,
    point: 'Si tous les poids sont différents, l’arbre couvrant de poids minimal est unique.' },
  { id: 'prim', short: 'Algorithme de Prim', title: 'Comment fonctionne l’algorithme de Prim', Figure: () => <RunFigure algorithm="prim" />,
    text: <><p>Prim fait grandir un seul arbre, à partir de n’importe quel sommet.</p>
      <ol className="list-decimal space-y-1 pl-5"><li>Placer le sommet de départ dans l’arbre.</li><li>Examiner toutes les arêtes qui ont une extrémité dans l’arbre et l’autre en dehors.</li><li>Prendre la moins chère. Son extrémité extérieure entre dans l’arbre.</li><li>Recommencer jusqu’à ce qu’il ne reste aucun sommet en dehors.</li></ol>
      <p>À chaque tour, les deux parties de la propriété de la coupe sont « dans l’arbre » et « en dehors ». Une arête dont les deux extrémités sont dans l’arbre créerait un cycle. Elle n’est donc jamais candidate.</p></>,
    point: 'Les coûts choisis par Prim peuvent redescendre : 3, puis 2, puis 6. Il prend l’arête la moins chère qu’il peut atteindre, pas la moins chère de toutes.' },
  { id: 'kruskal', short: 'Algorithme de Kruskal', title: 'Comment fonctionne l’algorithme de Kruskal', Figure: () => <RunFigure algorithm="kruskal" />,
    text: <><p>Kruskal n’a pas besoin de sommet de départ. Il examine les arêtes de tout le graphe, de la moins chère à la plus chère.</p>
      <ol className="list-decimal space-y-1 pl-5"><li>Trier toutes les arêtes par poids croissant.</li><li>Prendre l’arête suivante.</li><li>Si ses extrémités sont dans des composantes différentes, la retenir et fusionner les composantes.</li><li>Si elles sont dans la même composante, l’arête créerait un cycle : la rejeter.</li><li>S’arrêter après n − 1 arêtes retenues.</li></ol>
      <p>En cours de route, le résultat est une forêt : plusieurs petits arbres qui finissent par n’en former qu’un.</p></>,
    point: 'Sur le cycle que créerait une arête rejetée, aucune arête n’est plus chère qu’elle : toutes les autres sont passées avant dans l’ordre du tri.' },
  { id: 'union-find', short: 'Union-Find', title: 'À quoi sert Union-Find', Figure: UnionFigure,
    text: <><p>Kruskal doit sans cesse répondre à la même question : ces deux sommets sont-ils déjà reliés ? Union-Find y répond presque instantanément.</p>
      <p>Chaque composante est enregistrée sous la forme d’un petit arbre de pointeurs. Le tableau parent contient, pour chaque sommet, le sommet suivant en remontant. Le sommet tout en haut est la racine, et il donne son nom à la composante.</p>
      <p><b className="text-ink">find(v)</b> suit les pointeurs jusqu’à la racine. Au retour, il rattache v directement à la racine. C’est la compression de chemin.</p>
      <p><b className="text-ink">union(a, b)</b> fusionne deux composantes en faisant pointer une racine vers l’autre. Le tableau rank sert à placer l’arbre le moins haut sous le plus haut. C’est l’union par rang.</p></>,
    point: 'Deux sommets sont reliés exactement quand find renvoie la même racine pour les deux.' },
  { id: 'complexity', short: 'Complexité', title: 'Complexité en temps et en espace', Figure: GrowthFigure,
    text: <><p>Soit V le nombre de sommets et E le nombre d’arêtes.</p>
      <p><b className="text-ink">Prim</b> dépend de la façon de trouver l’arête sortante la moins chère. Parcourir toutes les arêtes à chaque tour coûte O(V · E). Un tableau qui garde la meilleure arête de chaque sommet donne O(V²). Une file de priorité donne O(E log V).</p>
      <p><b className="text-ink">Kruskal</b> est dominé par le tri : O(E log E). Comme E est inférieur à V², log E est inférieur à 2 log V, ce qui revient à O(E log V).</p>
      <p><b className="text-ink">Mémoire.</b> Les deux algorithmes ont besoin de O(V) pour leurs propres données. Le graphe lui-même occupe O(V + E), et Kruskal garde en plus une copie triée des arêtes.</p></>,
    point: 'Peu d’arêtes par sommet : Kruskal, ou Prim avec une file de priorité. Presque toutes les paires reliées : Prim avec un tableau.' },
  { id: 'limits', short: 'Usages et limites', title: 'À quoi sert un ACM, et quelles sont ses limites', Figure: LimitFigure,
    text: <><p>La même question se pose partout où il faut tout relier à moindre coût : réseaux téléphoniques et de fibre optique, conduites d’eau, câblage des circuits imprimés. Otakar Borůvka a publié le premier algorithme connu en 1926, pour planifier le réseau électrique de Moravie. Retirer les arêtes les plus chères d’un ACM permet aussi de regrouper des données proches : c’est la classification hiérarchique à lien simple, ou saut minimum.</p>
      <p>Un arbre couvrant de poids minimal est la dorsale la moins chère, pas un réseau complet. Il n’a aucune chaîne de secours, donc un seul câble rompu le coupe en deux. Essayez sur le dessin.</p>
      <p>Un vrai réseau d’aéroport aurait besoin de liaisons redondantes, et de limites sur les délais et la capacité. L’ACM est un point de départ et une borne inférieure : aucun réseau connexe ne peut coûter moins cher.</p></>,
    point: 'Le réseau le moins cher et le réseau le plus fiable sont deux objectifs différents.' },
]
