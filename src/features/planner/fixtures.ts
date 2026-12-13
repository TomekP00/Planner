import { CandyOff, Dumbbell, Footprints } from 'lucide-react'

// Temporary Phase 02 presentation fixtures. Never write these to storage.
export const sampleTasks = [
  { id: 'reading', name: 'Przeczytać 10 stron', streak: 8, done: false },
  { id: 'english', name: 'Nauka angielskiego', streak: 3, done: false },
  { id: 'project', name: 'Praca nad projektem', done: false },
  { id: 'water', name: 'Wypić 3 litry wody', done: true },
  { id: 'mobility', name: 'Poranna mobilizacja', done: true },
]

export const sampleGoals = [
  { id: 'gym', name: 'Siłownia', icon: Dumbbell, count: 2, target: 4 },
  { id: 'walk', name: 'Dłuższy spacer', icon: Footprints, count: 1, target: 2 },
]

export const sampleResolution = {
  name: 'Bez słodyczy',
  icon: CandyOff,
  days: 18,
  longest: 24,
}
