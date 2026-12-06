// Opt-in numeric diagnostics for disposable native fixture runs only.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  let rafCallbacks = 0;
  let glDraws = 0;
  let canvasFills = 0;
  let visibilityEvents = 0;
  let nativeEvents = 0;
  const originalRaf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) => originalRaf((time) => {
    rafCallbacks++;
    callback(time);
  });
  const glDraw = WebGL2RenderingContext.prototype.drawArrays;
  WebGL2RenderingContext.prototype.drawArrays = function (...args) {
    glDraws++;
    return glDraw.apply(this, args);
  };
  const fill = CanvasRenderingContext2D.prototype.fillRect;
  CanvasRenderingContext2D.prototype.fillRect = function (...args) {
    canvasFills++;
    return fill.apply(this, args);
  };
  document.addEventListener('visibilitychange', () => { visibilityEvents++; });
  window.addEventListener('mosaic-native-visibility', () => { nativeEvents++; });
  setInterval(() => {
    const values = [document.hidden ? 1 : 0,
      document.documentElement?.dataset.mosaicNativeMinimized === 'true' ? 1 : 0,
      rafCallbacks, glDraws, canvasFills, visibilityEvents, nativeEvents];
    document.title = `MOSAIC_LIFECYCLE ${values.join(',')}`;
    rafCallbacks = glDraws = canvasFills = 0;
  }, 2000);
})();
