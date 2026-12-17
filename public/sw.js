// Cronica — Orașul Vieții Tale · Lightweight PWA Service Worker (Notifications + Deep Link Focus)
self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Focus existing Cronica tab (or open it) when the user taps a native notification
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetView = event.notification?.data?.targetView || 'citadel';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          client.postMessage({ type: 'CRONICA_NOTIFICATION_CLICK', targetView });
          return;
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow('/');
      }
      return undefined;
    })
  );
});
