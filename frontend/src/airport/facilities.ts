/** The eight vertices of the exercise and where they stand in the model (metres, runway-aligned). */
export interface Facility {
  id: string
  u: number
  v: number
  /** Height of the building (an estimate in every case) and of its label. */
  top: number
  tag: number
  /** Footprint used to highlight the building. */
  box: [u0: number, u1: number, v0: number, v1: number]
  /** Shifts the label sideways where two buildings stand close together. */
  lean?: [du: number, dv: number]
  /** Camera for the close-up: distance, tilt, turn. */
  view: [r: number, tilt: number, turn: number]
  invented: boolean
  role: string
  source: string
}

export const FACILITIES: Facility[] = [
  { id: 'T', u: -520, v: 575, top: 20, tag: 120, box: [-859, -187, 494, 661], view: [980, 66, 26], invented: false,
    role: 'Enregistrement, embarquement et bagages des terminaux 1 et 2, qui forment un seul ensemble.',
    source: 'Les deux terminaux sont dessinés et nommés sur la carte d’aérodrome officielle.' },
  { id: 'C', u: 104, v: 552, top: 43, tag: 150, box: [12, 118, 540, 581], view: [430, 70, 24], invented: false,
    role: 'Les contrôleurs guident les avions au sol et en vol à proximité de l’aéroport.',
    source: 'La carte officielle désigne ce bloc par TWR MET, tour et service météorologique. Dans ce modèle, la position exacte et la hauteur de la tour sont approximatives.' },
  { id: 'S', u: -50, v: 540, top: 9, tag: 40, lean: [-40, -150], box: [-92, -9, 529, 564], view: [330, 64, 18], invented: false,
    role: 'Équipes de sauvetage et de lutte contre l’incendie, à alerter en quelques secondes.',
    source: 'La carte officielle indique ici le SLIA, le service de sauvetage et de lutte contre l’incendie des aéronefs.' },
  { id: 'O', u: -1150, v: 850, top: 19, tag: 110, box: [-1192, -1108, 820, 880], view: [420, 64, 26], invented: true,
    role: 'Coordonne les portes d’embarquement, le personnel, les véhicules et les perturbations dans tout l’aéroport.',
    source: 'Aucune source publique consultée n’indique son emplacement. Le bâtiment est donc placé sur un terrain libre.' },
  { id: 'R', u: 250, v: -800, top: 34, tag: 120, box: [215, 300, -830, -770], view: [430, 68, 30], invented: true,
    role: 'Recueille les données de surveillance et les transmet à la tour.',
    source: 'Volontairement sans rapport avec une installation réelle. Il se trouve au-delà des pistes, pour que l’exercice contienne des câbles chers.' },
  { id: 'D', u: 1065, v: 760, top: 14, tag: 100, box: [1015, 1115, 728, 792], view: [430, 64, 22], invented: true,
    role: 'Serveurs et stockage dont dépendent toutes les autres installations.',
    source: 'Il est placé sur un terrain libre près de la zone de fret.' },
  { id: 'F', u: 787, v: 508, top: 17, tag: 100, box: [716, 843, 434, 598], view: [620, 64, 24], invented: false,
    role: 'Traite le fret aérien et ses données douanières.',
    source: 'OpenStreetMap indique que ce bâtiment sert au fret. La carte officielle montre des hangars de fret dans la même zone.' },
  { id: 'M', u: -1513, v: 411, top: 23, tag: 120, box: [-1613, -1412, 379, 446], view: [640, 64, 28], invented: false,
    role: 'Ateliers où les avions sont inspectés et réparés.',
    source: 'La carte officielle nomme cette zone ZIRAM, la zone industrielle de Royal Air Maroc.' },
]
export const facility = (id: string) => FACILITIES.find((f) => f.id === id)!

/** In the last level the vertices leave their buildings and take the layout of the graph, scaled and placed here. */
export const BOARD = { u: -20, v: 300, scale: 0.62 }
