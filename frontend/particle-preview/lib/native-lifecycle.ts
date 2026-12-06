/** A native minimize hint complements the document visibility state. */
export function decorativeRenderingPaused(): boolean {
  return typeof document !== 'undefined' &&
    (document.hidden || document.documentElement?.dataset.mosaicNativeMinimized === 'true')
}

export function observeDecorativeVisibility(listener: () => void): () => void {
  document.addEventListener('visibilitychange', listener)
  window.addEventListener('mosaic-native-visibility', listener)
  return () => {
    document.removeEventListener('visibilitychange', listener)
    window.removeEventListener('mosaic-native-visibility', listener)
  }
}
