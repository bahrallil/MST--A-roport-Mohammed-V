import { flyTo, go, graphOf, LEVELS, setCompare, simulate, useApp } from '../app/store'
import { getTrace } from '../engine/engine'

export interface Stop { short: string; minutes: number; notes: string[]; /** Where the notes hide the least. */ side?: 'right'; open: (from: number | null) => void }

const lesson = (id: string) => () => { useApp.setState({ lesson: id }); go('learn') }

/** The talk. Every stop sets the whole state it needs, so any of them can be opened at any time. */
export const STOPS: Stop[] = [
  { short: 'Problème', minutes: 1.5, open: () => { go('airport'); flyTo(LEVELS[0], 2) },
    notes: ['Voici l’aéroport international Mohammed V de Casablanca. Il a dépassé 11 millions de passagers en 2025.',
      'Imaginez que l’aéroport veuille relier huit installations par une dorsale en fibre optique. Chaque câble possible a un coût.',
      'La question de l’exposé : quels câbles relient tout pour le coût total le plus bas ?',
      'À dire clairement : l’aéroport est réel, le réseau et ses coûts sont inventés.'] },
  { short: 'Aéroport', minutes: 1, open: (from) => { go('airport'); flyTo(LEVELS[1], from === 0 ? 5 : 2) },
    notes: ['Les repères bleus indiquent un emplacement visible sur les cartes publiques : terminal, tour, secours, fret, maintenance.',
      'Les repères violets sont inventés pour l’exercice : centre des opérations, centre radar, centre de données.',
      'Sélectionnez un repère pour afficher ses détails. Faites glisser pour regarder autour.'] },
  { short: 'Graphe', minutes: 1.5, open: (from) => { go('airport'); flyTo(LEVELS[3], from === 1 || from === 0 ? 8 : 2) },
    notes: ['Les bâtiments disparaissent, car le problème n’a besoin que de deux choses : quelles installations existent, et quelles paires on peut relier.',
      'Les installations sont les sommets, les câbles possibles sont les arêtes, les coûts sont les poids. Les arêtes ne sont pas orientées.',
      'Il y a 8 sommets et 14 arêtes. Le graphe est connexe, donc une solution existe.'] },
  { short: 'Objectif', minutes: 2, open: lesson('minimum'),
    notes: ['Un arbre couvrant relie les 8 sommets avec 7 arêtes et ne contient aucun cycle.',
      'Ce graphe a 1 040 arbres couvrants. Ils coûtent entre 45 et 81, et un seul coûte 45.',
      'Laissez le public choisir des arêtes, puis comparez le résultat avec le graphique.',
      'Propriété de la coupe : quand on sépare les sommets en deux parties, l’arête la moins chère entre elles est toujours un choix sûr. Les deux algorithmes reposent sur elle.'] },
  { short: 'Prim', minutes: 2, open: lesson('prim'),
    notes: ['Prim fait grandir un seul arbre à partir d’un sommet de départ, ici le terminal principal. Appuyez sur Lecture.',
      'Les arêtes jaunes sont les candidates. Prim prend la moins chère.',
      'L’ordre est 3, 2, 6, 8, 9, 5, 12. Le 2 vient après le 3, car Prim ne voit que les arêtes qu’il peut atteindre.',
      'Coût total : 45.'] },
  { short: 'Kruskal', minutes: 2, open: lesson('kruskal'),
    notes: ['Kruskal trie toutes les arêtes et les prend de la moins chère à la plus chère. Appuyez sur Lecture.',
      'Les couleurs montrent quels sommets sont déjà reliés. La même couleur aux deux extrémités signifie que cette arête créerait un cycle.',
      'Il retient 2, 3, 5, 6, 8, 9 et 12. Il rejette 4, 7, 10 et 11.',
      'Union-Find répond presque instantanément à la question « même composante ou non ? ».'] },
  { short: 'Code', minutes: 2.5, side: 'right', open: () => {
      const jump = (at: number) => simulate({ algorithm: 'kruskal', graph: 'airport', start: 'T', detail: 'lines', at })
      getTrace('kruskal', graphOf('airport'), 'T').then((t) => jump(Math.max(0, t.steps.findIndex((s) => s.state.look === 'TC'))), () => jump(0))
    },
    notes: ['C’est une vraie exécution du fichier Python, enregistrée ligne par ligne. Rien n’est imité dans le navigateur.',
      'L’écran s’ouvre au moment où Kruskal examine T–C, la première arête qu’il rejette. Avancez avec la flèche droite.',
      'Regardez la condition : les deux côtés donnent la même racine, donc le test vaut False et l’arête est rejetée.',
      'Les variables modifiées sont mises en évidence. Cliquez sur une section du code pour une explication courte ou détaillée.'] },
  { short: 'Comparaison', minutes: 1.5, open: () => {
      setCompare({ left: { algorithm: 'prim', graph: 'airport' }, right: { algorithm: 'kruskal', graph: 'airport' }, at: 0, playing: false })
      go('compare')
    },
    notes: ['Appuyez sur Lecture. Les deux algorithmes avancent décision par décision sur le même graphe.',
      'Ils prennent les arêtes dans un ordre différent, mais aboutissent au même arbre, car tous les coûts sont différents.',
      'Faites défiler la page vers le bas pour voir le tableau et la croissance mesurée du travail.',
      'Choisissez « Coûts égaux » des deux côtés pour montrer deux arbres différents de même coût total.'] },
  { short: 'Limites', minutes: 1, open: lesson('limits'),
    notes: ['Cliquez sur un câble vert : une seule panne coupe le réseau en deux.',
      'Deux câbles de secours font passer le coût de 45 à 74. Aucune panne isolée ne peut alors couper le réseau.',
      'Un arbre couvrant de poids minimal est la dorsale la moins chère et une borne inférieure. Ce n’est pas un réseau complet et tolérant aux pannes.',
      'Autres usages : réseaux d’électricité et d’eau, circuits imprimés, classification de données.'] },
]
export const TALK = STOPS.reduce((s, x) => s + x.minutes, 0)

export function openStop(i: number) {
  const { present } = useApp.getState()
  useApp.setState({ present: { ...present, on: true, stop: i, startedAt: present.startedAt ?? Date.now() } })
  STOPS[i].open(present.on ? present.stop : null)
}
export const startTalk = () => { useApp.setState((s) => ({ present: { ...s.present, on: false, startedAt: null } })); openStop(0) }
export const endTalk = () => useApp.setState((s) => ({ present: { ...s.present, on: false, notes: false, startedAt: null } }))
