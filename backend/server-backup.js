require("dotenv").config();

const express = require("express");
const cors = require("cors");
const multer = require("multer");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: [
        "http://127.0.0.1:5500",
        "http://localhost:5500"
    ]
}));

app.use(express.json());

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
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

// Test whether the backend is running
app.get("/", (req, res) => {
    res.send("Leafy backend is running! 🌱");
});

// Identify a plant using Pl@ntNet
app.post("/api/identify", upload.single("plantImage"), async (req, res) => {
    try {
        if (!process.env.PLANTNET_API_KEY) {
            return res.status(500).json({
                error: "Pl@ntNet API key is missing."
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

        formData.append(
            "images",
            imageBlob,
            req.file.originalname
        );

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
            console.error("Pl@ntNet error:", response.status, result);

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
            plants: plants
        });

    } catch (error) {
        console.error("Identification error:", error);

        res.status(500).json({
            error: "Something went wrong while identifying the plant."
        });
    }
});

// Handle upload errors
app.use((error, req, res, next) => {
    res.status(400).json({
        error: error.message || "Upload failed."
    });
});

app.listen(PORT, () => {
    console.log(`Leafy backend running at http://localhost:${PORT}`);
});