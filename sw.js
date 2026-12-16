
// ======================================
// 🌱 LEAFY SERVICE WORKER
// ======================================

// INSTALL
self.addEventListener("install", (event) => {
    console.log("Leafy Service Worker Installed!");
    self.skipWaiting();
});

// ACTIVATE
self.addEventListener("activate", (event) => {
    console.log("Leafy Service Worker Activated!");

    event.waitUntil(
        self.clients.claim()
    );
});

// ======================================
// RECEIVE PUSH NOTIFICATIONS
// ======================================

self.addEventListener("push", (event) => {

    console.log("LEAFY PUSH EVENT RECEIVED!");

    let data = {
        title: "Leafy Plant Reminder 🌱",
        body: "It's time to check your plant!",
        icon: "images/icon-192.png",
        url: "./index.html"
    };

    if (event.data) {
        try {
            data = {
                ...data,
                ...event.data.json()
            };
        } catch (error) {
            data.body = event.data.text();
        }
    }

    const options = {
        body: data.body,
        icon: data.icon,
        tag: "leafy-reminder",
        data: {
            url: data.url || "./index.html"
        }
    };

    event.waitUntil(
        self.registration.showNotification(
            data.title,
            options
        )
    );

});

// ======================================
// OPEN WEBSITE WHEN NOTIFICATION IS CLICKED
// ======================================

self.addEventListener("notificationclick", (event) => {

    event.notification.close();

    const targetUrl = new URL(
        event.notification.data?.url || "./index.html",
        self.location.origin
    ).href;

    event.waitUntil(

        self.clients.matchAll({
            type: "window",
            includeUncontrolled: true
        }).then((clients) => {

            for (const client of clients) {
                if (client.url === targetUrl && "focus" in client) {
                    return client.focus();
                }
            }

            return self.clients.openWindow(targetUrl);

        })

    );

});
