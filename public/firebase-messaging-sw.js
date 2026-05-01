/* eslint-disable */
// Firebase Cloud Messaging service worker.
// Served at /firebase-messaging-sw.js. Uses the compat scripts so it
// works inside the service worker environment without bundler help.

importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.14.0/firebase-messaging-compat.js');

// Replace these placeholders at deploy time, or have the page postMessage
// the config to this SW on activation. For now we read from a globally
// injected FIREBASE_CONFIG (populated by a small inline script in index.html).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'FIREBASE_CONFIG') {
    if (!firebase.apps.length) {
      firebase.initializeApp(event.data.config);
      const messaging = firebase.messaging();
      messaging.onBackgroundMessage((payload) => {
        const title = payload.notification?.title || 'Family Hub';
        const options = {
          body: payload.notification?.body,
          icon: '/icon.png',
          data: payload.data,
        };
        self.registration.showNotification(title, options);
      });
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(self.clients.matchAll({ type: 'window' }).then((clients) => {
    if (clients.length > 0) return clients[0].focus();
    return self.clients.openWindow('/');
  }));
});
