
require("dotenv").config({ path: __dirname + "/.env" });

const express = require("express");
const cors = require("cors");
const multer = require("multer");
const webpush = require("web-push");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500",
        /^https:\/\/.*\.vercel\.app$/
    ]
}));

app.use(express.json());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (
            file.mimetype === "image/jpeg" ||
            file.mimetype === "image/png"
        ) {
            callback(null, true);
        } else {
            callback(new Error("Please upload a JPG or PNG image."));
        }
    }
});

// Web Push configuration
const publicKey = process.env.VAPID_PUBLIC_KEY;
const privateKey = process.env.VAPID_PRIVATE_KEY;

if (publicKey && privateKey) {
    webpush.setVapidDetails(
        "mailto:leafy@example.com",
        publicKey,
        privateKey
    );
}

// Store subscriptions so they survive server restarts
const subscriptionsFile = path.join(__dirname, "subscriptions.json");

function getSubscriptions() {
    try {
        if (fs.existsSync(subscriptionsFile)) {
            return JSON.parse(
                fs.readFileSync(subscriptionsFile, "utf8")
            );
        }
    } catch (error) {
        console.error("Subscription read error:", error);
    }
    return [];
}

function saveSubscriptions(subscriptions) {
    fs.writeFileSync(
        subscriptionsFile,
        JSON.stringify(subscriptions, null, 2)
    );
}

// Backend test
app.get("/", (req, res) => {
    res.send("Leafy backend is running! 🌱");
});

// Give frontend the public VAPID key
app.get("/api/vapid-public-key", (req, res) => {
    if (!publicKey || !privateKey) {
        return res.status(500).json({
            error: "VAPID keys are missing."
        });
    }

    res.json({ publicKey });
});

// Save browser push subscription
app.post("/api/subscribe", (req, res) => {
    if (!publicKey || !privateKey) {
        return res.status(500).json({
            error: "Web Push is not configured."
        });
    }

    const subscription = req.body;

    if (
        !subscription ||
        !subscription.endpoint ||
        !subscription.keys?.p256dh ||
        !subscription.keys?.auth
    ) {
        return res.status(400).json({
            error: "Invalid push subscription."
        });
    }

    const subscriptions = getSubscriptions();

    const updated = subscriptions.filter(
        item => item.endpoint !== subscription.endpoint
    );

    updated.push(subscription);
    saveSubscriptions(updated);

    res.json({
        success: true,
        message: "Push subscription saved!"
    });
});

// Send a test notification
app.post("/api/test-notification", async (req, res) => {
    if (!publicKey || !privateKey) {
        return res.status(500).json({
            error: "Web Push is not configured."
        });
    }

    const subscriptions = getSubscriptions();

    if (subscriptions.length === 0) {
        return res.status(400).json({
            error: "No browser subscriptions found."
        });
    }

    const payload = JSON.stringify({
        title: "Leafy 🌱",
        body: "Your plant is waiting for some care!",
        url: "/"
    });

    const results = await Promise.allSettled(
        subscriptions.map(subscription =>
            webpush.sendNotification(subscription, payload)
        )
    );

    const active = subscriptions.filter((subscription, index) => {
        const result = results[index];

        if (
            result.status === "rejected" &&
            result.reason?.statusCode === 410
        ) {
            return false;
        }

        return true;
    });

    saveSubscriptions(active);

    res.json({
        success: true,
        sent: results.filter(r => r.status === "fulfilled").length,
        failed: results.filter(r => r.status === "rejected").length
    });
});

// Identify plants using PlantNet
app.post("/api/identify", upload.single("plantImage"), async (req, res) => {
    try {
        if (!process.env.PLANTNET_API_KEY) {
            return res.status(500).json({
                error: "PlantNet API key is missing."
            });
        }

        if (!req.file) {
            return res.status(400).json({
                error: "Please upload a plant image."
            });
        }

        const formData = new FormData();

        const imageBlob = new Blob(
            [req.file.buffer],
            { type: req.file.mimetype }
        );

        formData.append("images", imageBlob, req.file.originalname);
        formData.append("organs", "auto");

        const apiURL =
            "https://my-api.plantnet.org/v2/identify/all?api-key=" +
            encodeURIComponent(process.env.PLANTNET_API_KEY);

        const response = await fetch(apiURL, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("PlantNet error:", response.status, result);

            return res.status(response.status).json({
                error: result.message || "Plant identification failed."
            });
        }

        const plants = (result.results || []).slice(0, 5).map(item => ({
            scientificName: item.species?.scientificName || "Unknown",
            commonNames: item.species?.commonNames || [],
            confidence: Math.round((item.score || 0) * 100)
        }));

        res.json({
            success: true,
            plants
        });

    } catch (error) {
        console.error("Identification error:", error);

        res.status(500).json({
            error: "Something went wrong while identifying the plant."
        });
    }
});

// Handle errors
app.use((error, req, res, next) => {
    res.status(400).json({
        error: error.message || "Request failed."
    });
});

module.exports = app;

if (require.main === module) {
    app.listen(PORT, () => {
        console.log(`Leafy backend running on port ${PORT}`);
    });
}
