// Cloudflare Web Analytics: cookieless, so no consent bar is needed.
// It sets no cookies and stores nothing on the visitor's device.
// Usage: <script src="/analytics.js" data-token="TOKEN" defer></script>
// Leave data-token empty until the Cloudflare token exists: nothing loads.
(function () {
  var self = document.currentScript;
  var token = self && self.getAttribute('data-token');
  if (!token) return;
  // Load the beacon once only, even if this file runs again or another beacon is already on the page.
  if (window.__cfBeaconLoaded || document.querySelector('script[src*="cloudflareinsights.com/beacon"]')) return;
  window.__cfBeaconLoaded = true;
  var s = document.createElement('script');
  s.defer = true;
  s.src = 'https://static.cloudflareinsights.com/beacon.min.js';
  s.setAttribute('data-cf-beacon', JSON.stringify({ token: token }));
  document.head.appendChild(s);
})();
