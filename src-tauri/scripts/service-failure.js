// Inform the owner when an app-owned disposable service exits unexpectedly.
(() => {
  if (location.origin !== 'http://127.0.0.1:3162') return;
  window.__mosaicServiceFailed = () => {
    if (document.getElementById('mosaic-native-service-failed')) return;
    const notice = document.createElement('div');
    notice.id = 'mosaic-native-service-failed';
    notice.setAttribute('role', 'alert');
    notice.textContent = 'The local service stopped. Close MOSAIC and reopen it to start a fresh private session.';
    Object.assign(notice.style, {
      position: 'fixed', left: '1rem', right: '1rem', top: '1rem', zIndex: '2147483647',
      padding: '1rem 1.25rem', borderRadius: '1rem', background: 'rgba(28, 23, 27, .96)',
      color: '#fff', boxShadow: '0 12px 40px rgba(0, 0, 0, .55)', font: '16px system-ui'
    });
    document.body?.appendChild(notice);
  };
})();
