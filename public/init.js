(function () {
  var BUILD = 'dev';
  try {
    var meta = document.querySelector('meta[name="kliq-build"]');
    if (meta && meta.getAttribute('content')) BUILD = meta.getAttribute('content');
  } catch (e) {}

  try {
    var v = localStorage.getItem('kliq365_cookie_consent');
    if (v === null || v === '') document.documentElement.setAttribute('data-cookie-banner', 'pending');
  } catch (e) {}

  try {
    var entered = localStorage.getItem('kliq365-has-entered') === 'true';
    var authed = false;
    try {
      authed = !!(sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token'));
    } catch (e2) {}
    if (entered || authed) {
      document.documentElement.setAttribute('data-skip-landing-shell', '1');
    }
  } catch (e) {}

  // Bust SW / Cache Storage only when deploy version changes (not every visit).
  try {
    var stored = localStorage.getItem('kliq365_asset_version');
    if (stored !== BUILD) {
      localStorage.setItem('kliq365_asset_version', BUILD);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(function (regs) {
          regs.forEach(function (r) { r.unregister(); });
        });
      }
      if (window.caches && caches.keys) {
        caches.keys().then(function (keys) {
          keys.forEach(function (k) { caches.delete(k); });
        });
      }
    }
  } catch (e) {}
})();
