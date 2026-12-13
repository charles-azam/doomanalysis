type Fleet = { base: { year: number; units: number }; end: number; life: number }

/** All shipments enter service. A machine retires before its (life + 1)th calendar year. */
export function fleetAt({ base, end, life, growth }: Fleet & { growth: number }) {
  if (!Number.isInteger(end - base.year) || end < base.year || !Number.isInteger(life) || life < 1 ||
      !(base.units > 0) || !Number.isFinite(growth) || growth < 0) throw new RangeError('Invalid fleet assumptions')
  let fleet = 0
  let shipped = 0
  for (let year = Math.max(base.year, end - life + 1); year <= end; year++) {
    shipped = base.units * (1 + growth) ** (year - base.year)
    fleet += shipped
  }
  return { fleet, shipped }
}

/** Smallest nonnegative annual growth rate that reaches the target at year end. */
export function requiredGrowth({ target, ...scenario }: Fleet & { target: number }) {
  if (!Number.isFinite(target) || target <= 0) throw new RangeError('Invalid target')
  const size = (growth: number) => fleetAt({ ...scenario, growth }).fleet
  if (size(0) >= target) return 0
  if (scenario.end === scenario.base.year) throw new RangeError('No time to grow')
  let low = 0
  let high = 1
  while (size(high) < target) high *= 2
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2
    if (size(mid) >= target) high = mid
    else low = mid
  }
  return high
}

export function assistance({ attempts, minutesPerCall, success }: {
  attempts: number; minutesPerCall: number; success: number
}) {
  if (!(success >= 0 && success <= 1) || !Number.isInteger(attempts) || attempts < 0 ||
      !Number.isFinite(minutesPerCall) || minutesPerCall < 0) throw new RangeError('Invalid shift assumptions')
  const calls = attempts * (1 - success)
  return { calls, minutes: calls * minutesPerCall }
}
