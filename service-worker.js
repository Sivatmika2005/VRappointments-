self.addEventListener('install', (event) => {
  // Skip waiting so the service worker activates immediately on first load
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  // Claim clients so the service worker starts controlling the page immediately
  event.waitUntil(self.clients.claim());
});

// Placeholder for future notification/push logic
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const title = data.title || 'Appointment Reminder';
  const options = {
    body: data.body || '',
    icon: 'images/logo1.jpeg',
  };
  event.waitUntil(self.registration.showNotification(title, options));
});
