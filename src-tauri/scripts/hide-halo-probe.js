// Disposable profiling only: keep the avatar, exclude silver halo work.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = '.silver-particle-halo { display: none !important; }';
    document.head.appendChild(style);
  }, { once: true });
})();
