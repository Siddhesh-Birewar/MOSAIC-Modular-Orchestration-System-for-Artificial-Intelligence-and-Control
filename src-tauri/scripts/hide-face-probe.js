// Disposable profiling only: keep the halo, exclude avatar canvas work.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = '.pink-particle-canvas { display: none !important; }';
    document.head.appendChild(style);
  }, { once: true });
})();
