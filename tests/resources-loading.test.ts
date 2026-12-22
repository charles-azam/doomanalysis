import assert from 'node:assert/strict'
import { test } from 'node:test'
import { observeSection } from '../src/components/earth/useNearbySection.ts'

function section({ hash = '', observer = true }: { hash?: string; observer?: boolean } = {}) {
  const inside = {},
    outside = {}
  let revealed = 0,
    disconnected = 0
  let notify: (entries: { isIntersecting: boolean }[]) => void = () => {}
  const win = Object.assign(new EventTarget(), {
    location: { hash },
    IntersectionObserver: observer
      ? class {
          constructor(fn: typeof notify, options: { rootMargin: string }) {
            notify = fn
            assert.equal(options.rootMargin, '900px 0px')
          }
          observe(element: unknown) {
            assert.equal(element, node)
          }
          disconnect() {
            disconnected++
          }
        }
      : undefined,
  })
  const node = Object.assign(new EventTarget(), {
    ownerDocument: {
      defaultView: win,
      getElementById: (id: string) => (id === 'mounted' ? inside : id === 'earlier' ? outside : null),
    },
    contains: (target: unknown) => target === inside,
  }) as unknown as HTMLElement
  const stop = observeSection({
    node,
    margin: 900,
    reveal: () => {
      revealed++
    },
  })
  return {
    stop,
    count: () => [revealed, disconnected],
    enter: (isIntersecting: boolean) => notify([{ isIntersecting }]),
    interact: (name: string) => node.dispatchEvent(new Event(name)),
    follow: (next: string) => {
      win.location.hash = next
      win.dispatchEvent(new Event('hashchange'))
    },
  }
}

test('A direct section link loads data on mount, with no wait for the viewport', () => {
  const target = section({ hash: '#mounted' })
  assert.deepEqual(target.count(), [1, 1])
  target.follow('#mounted')
  target.enter(true)
  target.stop?.()
  assert.deepEqual(target.count(), [1, 1])
})

test('Unrelated or unknown links leave the section waiting until it approaches the viewport', () => {
  const target = section({ hash: '#earlier' })
  target.follow('#missing')
  target.enter(false)
  assert.deepEqual(target.count(), [0, 0])
  target.enter(true)
  target.enter(true)
  target.interact('pointerdown')
  assert.deepEqual(target.count(), [1, 1])
})

test('Keyboard focus, pointer activity or navigation to a descendant load the section once', () => {
  for (const event of ['focusin', 'pointerdown', 'hashchange']) {
    const target = section()
    if (event === 'hashchange') target.follow('#mounted')
    else target.interact(event)
    assert.deepEqual(target.count(), [1, 1])
    target.interact('focusin')
    assert.deepEqual(target.count(), [1, 1])
  }
})

test('Unmounted sections ignore callbacks still waiting for delivery', () => {
  const target = section()
  target.stop?.()
  target.stop?.()
  target.enter(true)
  target.follow('#mounted')
  target.interact('focusin')
  assert.deepEqual(target.count(), [0, 1])
})

test('Without an observer, data still loads immediately', () => {
  const target = section({ observer: false })
  assert.deepEqual(target.count(), [1, 0])
})
