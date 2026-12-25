import type { Worker } from 'node:worker_threads'

/** Hands out the tasks one by one to the workers and keeps the answers in the order of the tasks. */
export function share<Task, Answer>({ pool, tasks, name, began }: { pool: Worker[]; tasks: Task[]; name: string; /** When the script started, for the times it prints. */ began: number }): Promise<Answer[]> {
  return new Promise((resolve, reject) => {
    const answers: Answer[] = []
    let next = 0, done = 0
    if (tasks.length === 0) resolve([])
    for (const worker of pool) {
      let mine = -1
      const give = (): void => { if (next < tasks.length) { mine = next++; worker.postMessage(tasks[mine]) } }
      worker.removeAllListeners()
      worker.on('error', reject)
      worker.on('message', (answer: Answer) => {
        answers[mine] = answer
        done++
        if (done % Math.max(1, Math.floor(tasks.length / 10)) === 0) console.log(`${name}: ${done} of ${tasks.length}, ${Math.round((Date.now() - began) / 1000)} s`)
        if (done === tasks.length) resolve(answers)
        else give()
      })
      give()
    }
  })
}
