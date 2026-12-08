// Pannello 200g: mostra le notifiche delle nuove prenotazioni anche con l'app
// chiusa e, al tocco, apre il pannello sulle prenotazioni.
// I messaggi arrivano da Firebase Cloud Messaging (solo dati: title, body, url).

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let payload = {};
  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {};
  }
  const data = payload.data || payload;
  const title = data.title || (payload.notification && payload.notification.title) || "Nuova prenotazione";
  const body = data.body || (payload.notification && payload.notification.body) || "";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: "/assets/pannello-192.png",
      badge: "/assets/admin-spiga.png",
      tag: "nuova-prenotazione-" + Date.now(),
      data: { url: data.url || "/riservato/dashboard?tab=reservations" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data && event.notification.data.url
    ? event.notification.data.url
    : "/riservato/dashboard?tab=reservations", self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if (client.url.startsWith(self.location.origin + "/riservato") && "focus" in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
