/** Backing-store pixels for the existing silver halo quality tiers. */
export function haloCanvasSize(width: number, height: number, devicePixelRatio: number, adaptiveScale: number) {
  const renderScale = adaptiveScale > 0.9 ? 1 : adaptiveScale > 0.75 ? 0.86 : 0.72;
  const dpr = Math.min(1.5, devicePixelRatio || 1) * renderScale;
  return {
    width: Math.max(1, Math.round(Math.max(1, width) * dpr)),
    height: Math.max(1, Math.round(Math.max(1, height) * dpr)),
  };
}
