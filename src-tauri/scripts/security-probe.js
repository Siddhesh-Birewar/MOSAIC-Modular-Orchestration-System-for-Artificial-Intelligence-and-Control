// Explicit opt-in, synthetic native callback checks. No credentials or private data.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  const show = (status) => { document.title = `MOSAIC_SECURITY ${status}`; };
  const mount = () => {
    const panel = document.createElement('div');
    panel.setAttribute('aria-label', 'Disposable native security probe');
    panel.style.cssText = 'position:fixed;top:150px;right:12px;z-index:2147483647;display:grid;gap:6px;background:#111;color:#fff;padding:8px;border:1px solid #888';
    for (const [label, action] of [
      ['Open blocked window', () => { window.open('https://example.invalid/blocked', '_blank'); show('window_attempted'); }],
      ['Attempt download', () => {
        const link = document.createElement('a');
        link.href = '/native-security-probe.txt'; link.download = 'mosaic-synthetic-probe.txt';
        document.body.appendChild(link); link.click(); link.remove(); show('download_attempted');
      }],
      ['Request blocked location', () => {
        navigator.geolocation.getCurrentPosition(
          () => show('permission_unexpected_grant'),
          () => show('permission_denied'));
      }],
      ['Navigate outside origin', () => { location.assign('https://example.invalid/blocked'); show('navigation_attempted'); }],
    ]) {
      const button = document.createElement('button');
      button.type = 'button'; button.textContent = label;
      button.style.cssText = 'font:14px sans-serif;color:#fff;background:#333;padding:8px;border:1px solid #aaa';
      button.addEventListener('click', action);
      panel.appendChild(button);
    }
    document.body.appendChild(panel);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, { once: true });
  else mount();
})();
