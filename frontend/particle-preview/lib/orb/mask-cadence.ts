/** A stable face needs fewer cross-context texture transfers than an active morph. */
export function silhouetteIntervalMs(input: {
  pointerActive: boolean
  pointerDown: boolean
  burst: number
  speaking: boolean
  spinning: boolean
  morph: number
  morphTarget: number
}): number {
  return input.pointerActive || input.pointerDown || input.burst > 0 ||
    input.speaking || input.spinning || input.morph > 0.95 ||
    Math.abs(input.morphTarget - input.morph) > 0.01 ? 66 : 180
}
