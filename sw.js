// ═══════════════════════════════════════════
// LUCA'S ART FILM — Service Worker v1
// Handles: offline caching, push notifications
// ═══════════════════════════════════════════

const CACHE_NAME = 'laf-v23';
const ASSETS = ['/', '/index.html', '/manifest.json', '/sw.js'];

// Install — cache core assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS))
  );
  self.skipWaiting();
});

// Activate — clean old caches
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

// Fetch — serve from cache, fallback to network
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      const fetched = fetch(event.request).then(response => {
        if (response && response.status === 200) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});

// Push notification received
self.addEventListener('push', event => {
  let data = { title: '🎬 Luca\'s Art Film', body: 'New notification', icon: 'https://drive.google.com/uc?export=view&id=1QGlVuT3QVvg07nZJIPB1fBKj7W0psYvI' };
  
  if (event.data) {
    try {
      data = { ...data, ...event.data.json() };
    } catch (e) {
      data.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: data.icon || 'https://drive.google.com/uc?export=view&id=1QGlVuT3QVvg07nZJIPB1fBKj7W0psYvI',
      badge: 'https://drive.google.com/uc?export=view&id=1QGlVuT3QVvg07nZJIPB1fBKj7W0psYvI',
      vibrate: [200, 100, 200],
      tag: data.tag || 'laf-notification',
      data: data.url || '/'
    })
  );
});

// Click on notification — open app
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then(clientList => {
      for (const client of clientList) {
        if (client.url.includes('lucasartfilm') && 'focus' in client) {
          return client.focus();
        }
      }
      return clients.openWindow(event.notification.data || '/');
    })
  );
});

// Message from main app — show notification
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    self.registration.showNotification(event.data.title || '🎬 Luca\'s Art Film', {
      body: event.data.body || '',
      icon: 'https://drive.google.com/uc?export=view&id=1QGlVuT3QVvg07nZJIPB1fBKj7W0psYvI',
      vibrate: [200, 100, 200],
      tag: event.data.tag || 'laf-' + Date.now(),
      data: '/'
    });
  }
});
