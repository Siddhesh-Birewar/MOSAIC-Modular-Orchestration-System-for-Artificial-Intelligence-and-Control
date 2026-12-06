// Opt-in synthetic mode selection for matched rendering measurements.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  let attempts = 0;
  const timer = setInterval(() => {
    const button = document.querySelector('button[aria-label="Transform face into orb"]');
    if (button) {
      button.click();
      clearInterval(timer);
    } else if (++attempts >= 30) clearInterval(timer);
  }, 100);
})();
