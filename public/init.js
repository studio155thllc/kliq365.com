(function () {
  try {
    var v = localStorage.getItem('kliq365_cookie_consent');
    if (v === null || v === '') document.documentElement.setAttribute('data-cookie-banner', 'pending');
  } catch (e) {}
  // Drop stale service workers / Cache Storage so old hashed /assets/* chunks cannot stick after deploy.
  try {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.getRegistrations().then(function (regs) {
        regs.forEach(function (r) { r.unregister(); });
      });
    }
  } catch (e) {}
  try {
    if (window.caches && caches.keys) {
      caches.keys().then(function (keys) {
        keys.forEach(function (k) { caches.delete(k); });
      });
    }
  } catch (e) {}
})();
