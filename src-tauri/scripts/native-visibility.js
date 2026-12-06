// One-way, nonprivileged signal from the native window to decorative renderers.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  window.__mosaicSetNativeMinimized = (minimized) => {
    const value = minimized === true;
    if (document.documentElement?.dataset.mosaicNativeMinimized === String(value)) return;
    document.documentElement?.setAttribute('data-mosaic-native-minimized', String(value));
    window.dispatchEvent(new Event('mosaic-native-visibility'));
  };
  const initialize = () => {
    if (!document.documentElement?.hasAttribute('data-mosaic-native-minimized')) {
      document.documentElement?.setAttribute('data-mosaic-native-minimized', 'false');
    }
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
