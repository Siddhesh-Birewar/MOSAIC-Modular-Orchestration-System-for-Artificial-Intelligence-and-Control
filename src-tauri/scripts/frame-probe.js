// Opt-in fixture-only frame timing probe. It never reads page content or storage.
(() => {
  if (!['http://127.0.0.1:3162','http://127.0.0.1:3163'].includes(window.location.origin)) return;
  if (window.__mosaicFrameProbeStarted) return;
  window.__mosaicFrameProbeStarted = true;
  const warmupMs = 2000;
  const sampleMs = 10000;
  const intervals = [];
  let first = 0;
  let previous = 0;
  let frame = 0;
  let completed = 0;

  function tick(now) {
    if (!first) first = now;
    const elapsed = now - first;
    if (elapsed >= warmupMs && previous) intervals.push(now - previous);
    previous = now;
    if (elapsed < warmupMs + sampleMs && !document.hidden) {
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    if (document.hidden || intervals.length < 2) return;
    intervals.sort((a, b) => a - b);
    const median = intervals[Math.floor(intervals.length / 2)];
    const p95 = intervals[Math.ceil(intervals.length * 0.95) - 1];
    const total = intervals.reduce((sum, value) => sum + value, 0);
    const result = {
      fps: +(1000 * intervals.length / total).toFixed(1),
      medianMs: +median.toFixed(2),
      p95Ms: +p95.toFixed(2),
      frames: intervals.length,
      dpr: window.devicePixelRatio,
      width: window.innerWidth,
      height: window.innerHeight,
      orb: document.querySelector('.mosaic-app')?.classList.contains('orb-mode') || document.querySelector('.mosaic-app')?.classList.contains('is-floating') ? 1 : 0,
      canvases: document.querySelectorAll('canvas').length,
      tier: ({ high: 0, balanced: 1, lightweight: 2 })[document.querySelector('.mosaic-app')?.dataset.renderTier] ?? 9,
      sample: completed + 1,
    };
    window.__mosaicFrameProbeResult = result;
    document.title = `MOSAIC_PROBE ${Object.values(result).join(',')}`;
    completed++;
    if (completed < 3) {
      intervals.length = 0;
      first = 0;
      previous = 0;
      start();
    }
  }

  function start() {
    if (!frame && !document.hidden && completed < 3) frame = requestAnimationFrame(tick);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      intervals.length = 0;
      first = 0;
      previous = 0;
    } else start();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
