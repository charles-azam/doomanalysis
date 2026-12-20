// The SVG is a schematic in the frontal plane. 240 drawing units per metre.
export const upperArm = 75
export const forearmAndGrip = 90

export function armPose({ progress, loadKg, gravity, reaches }: {
  progress:number; loadKg:number; gravity:number; reaches:readonly number[]
}) {
  const reach = reaches[0] + (reaches[1] - reaches[0]) * progress
  const dx = reach * 240
  const dy = 143 - 86 * progress
  const distance = Math.hypot(dx, dy)
  const projection = (upperArm ** 2 + distance ** 2 - forearmAndGrip ** 2) / (2 * distance)
  const height = Math.sqrt(upperArm ** 2 - projection ** 2)
  const ex = (projection * dx - height * dy) / distance
  const ey = (projection * dy + height * dx) / distance
  const degrees = 180 / Math.PI
  return {
    dx, dy, ex, ey, reach, torque: loadKg * gravity * reach,
    upper: Math.atan2(ey, ex) * degrees,
    lower: Math.atan2(dy - ey, dx - ex) * degrees,
  }
}
