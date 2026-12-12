export const bands = [
  { from: 0, label: '<0.5%', color: '#c7e3dd' },
  { from: 0.5, label: '0.5–1%', color: '#79bcb1' },
  { from: 1, label: '1–2%', color: '#287a7a' },
  { from: 2, label: '2–5%', color: '#f9ba76' },
  { from: 5, label: '5–10%', color: '#d3633c' },
  { from: 10, label: '≥10%', color: '#852d28' },
]
export const shade = (n: number | null) => (n === null ? '#e1e2db' : bands.findLast((b) => n >= b.from)!.color)
