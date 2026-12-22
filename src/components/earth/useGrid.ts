import { useState, useEffect } from 'react'
import { missing, type FieldLayer } from '../../model/earth/field.ts'
const cache = new Map<string, Promise<ArrayBuffer>>()

async function load(url: string) {
  const response = await fetch(url)
  if (!response.ok || !response.body) throw Error('Missing layer ' + url)
  return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
function grid(url: string) {
  const prev = cache.get(url)
  if (prev) return prev
  const request = load(url)
  cache.set(url, request)
  request.catch(() => cache.delete(url))
  if (cache.size > 7) cache.delete(cache.keys().next().value!)
  return request
}
export function useBinary(url?: string, expected?: number) {
  const [state, set] = useState<{ url: string; result?: ArrayBuffer; error?: boolean }>()
  useEffect(() => {
    if (!url) return
    let alive = true
    grid(url)
      .then((result) => {
        if (expected && expected !== result.byteLength) throw Error('Layer size mismatch')
        if (alive) set({ url, result })
      })
      .catch(() => {
        if (alive) set({ url, error: true })
      })
    return () => {
      alive = false
    }
  }, [url, expected])
  return state?.url === url ? state : undefined
}

export function combine({ layer, main, extra }: { layer: FieldLayer; main?: ArrayBuffer; extra?: ArrayBuffer }) {
  if (!main || (layer.minus && !extra)) return
  const cells = (layer.width * layer.width) / 2
  if (
    layer.frames &&
    (layer.frames.index < 0 ||
      layer.frames.index >= layer.frames.count ||
      main.byteLength !== cells * layer.frames.count * 2)
  )
    return
  const values = layer.frames ? new Uint16Array(main, layer.frames.index * cells * 2, cells) : new Uint16Array(main)
  if (!layer.minus || !extra) return values
  const base = new Uint16Array(extra),
    out = new Uint16Array(values.length)
  const valid = layer.minus.valid
  for (let i = 0; i < values.length; i++) {
    const a = values[i],
      b = base[i]
    out[i] = a === missing || b === missing || (valid && (!valid(a) || !valid(b))) ? missing : a - b + 32768
  }
  return out
}
export function useJSON<T>(url?: string) {
  const [state, set] = useState<{ url: string; value?: T; failed?: true }>()
  useEffect(() => {
    if (!url) return
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw Error('Missing source file')
        return response.json()
      })
      .then((value) => {
        if (!controller.signal.aborted) set({ url, value })
      })
      .catch(() => {
        if (!controller.signal.aborted) set({ url, failed: true })
      })
    return () => controller.abort()
  }, [url])
  return state?.url === url ? state : undefined
}
