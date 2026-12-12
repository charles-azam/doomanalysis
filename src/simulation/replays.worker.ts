import { compareCalendars, type Trial } from './sensitivity.ts'
self.onmessage = (event: MessageEvent<Trial>) => {
  const matrix = compareCalendars({
    trial: event.data,
    seeds: Array.from({ length: 100 }, (_, i) => i + 1),
    progress: (n) => {
      if (n % 4 === 0) self.postMessage({ progress: n })
    },
  })
  self.postMessage({ matrix, progress: 100 })
}
