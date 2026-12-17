
// =====================================
// 🌱 LEAFY - PLANT CARE COMPANION
// =====================================

// 1. PLANT DATABASE
const plantDatabase = {
    "money plant": {
        interval: 5,
        sunlight: "Bright, indirect sunlight.",
        fertilizer: "Use balanced liquid fertiliser once a month.",
        diseases: "Root rot, yellow leaves and leaf spots."
    },

    "snake plant": {
        interval: 14,
        sunlight: "Indirect sunlight or low light.",
        fertilizer: "Use mild succulent fertiliser during the growing season.",
        diseases: "Root rot and fungal leaf spots."
    },

    "aloe vera": {
        interval: 14,
        sunlight: "Bright sunlight.",
        fertilizer: "Use diluted succulent fertiliser occasionally.",
        diseases: "Root rot and fungal infections."
    },

    "peace lily": {
        interval: 4,
        sunlight: "Bright, indirect sunlight.",
        fertilizer: "Use diluted balanced fertiliser occasionally.",
        diseases: "Root rot and leaf spots."
    },

    "pothos": {
        interval: 7,
        sunlight: "Bright, indirect sunlight.",
        fertilizer: "Use balanced liquid fertiliser once a month.",
        diseases: "Root rot and bacterial leaf spots."
    }
};


// 2. LOAD SAVED PLANTS
let plants = JSON.parse(localStorage.getItem("leafyPlants")) || [];

plants = plants.map(plant => ({
    ...plant,
    pendingCheck: plant.pendingCheck || false
}));

let serviceWorkerRegistration = null;


// 3. SAVE PLANTS
function savePlants() {
    localStorage.setItem("leafyPlants", JSON.stringify(plants));
}


// 4. GET PLANT DETAILS
function getPlantDetails(name) {
    return plantDatabase[name.toLowerCase()] || null;
}


// 5. ADD A PLANT
function addPlant() {
    const input = document.getElementById("plantName");
    const name = input.value.trim();

    if (!name) {
        alert("Please enter a plant name!");
        return;
    }

    const existingPlant = plants.some(
        plant => plant.name.toLowerCase() === name.toLowerCase()
    );

    if (existingPlant) {
        alert("This plant is already in your list!");
        return;
    }

    const details = getPlantDetails(name);

    // Default soil-check interval for plants not in our database
    const interval = details ? details.interval : 3;

    const newPlant = {
        id: Date.now(),
        name: name,
        interval: interval,
        nextCheck: Date.now() + interval * 24 * 60 * 60 * 1000,
        pendingCheck: false,
        details: details
    };

    plants.push(newPlant);

    savePlants();
    displayPlants();
    displayReminders();
    showPlantInformation(newPlant);

    input.value = "";

    alert(name + " added successfully! 🌱");
}


// 6. DISPLAY PLANTS

function displayPlants() {
    const plantList = document.getElementById("plantList");

    if (plants.length === 0) {
        plantList.innerHTML = "<p>No plants added yet.</p>";
        return;
    }

    plantList.innerHTML = plants.map(plant => `
        <div class="plant-item">
            <h3>🪴 ${escapeHTML(plant.name)}</h3>

            <p>Soil check interval: ${plant.interval} days</p>

            <button data-action="care" data-id="${plant.id}">
                View Care
            </button>

            <button data-action="remove" data-id="${plant.id}">
                Remove Plant
            </button>
        </div>
    `).join("");
}


// 7. REMOVE A PLANT
function removePlant(id) {
    plants = plants.filter(plant => plant.id !== id);

    savePlants();
    displayPlants();
    displayReminders();

    if (plants.length > 0) {
        showPlantInformation(plants[0]);
    } else {
        clearPlantInformation();
    }
}


// 8. DISPLAY PLANT CARE INFORMATION
function showPlantInformation(plant) {
    const details = plant.details || getPlantDetails(plant.name);

    document.getElementById("wateringInfo").textContent =
        `Check the soil approximately every ${plant.interval} days. Water only when the soil needs it.`;

    document.getElementById("sunlightInfo").textContent =
        details
            ? details.sunlight
            : "Plant-specific sunlight information is not available yet.";

    document.getElementById("fertilizerInfo").textContent =
        details
            ? details.fertilizer
            : "Plant-specific fertiliser information is not available yet.";

    document.getElementById("diseaseInfo").textContent =
        details
            ? details.diseases
            : "Plant-specific disease information is not available yet.";
}


// 9. CLEAR PLANT INFORMATION
function clearPlantInformation() {
    document.getElementById("wateringInfo").textContent =
        "Watering requirements will appear here.";

    document.getElementById("sunlightInfo").textContent =
        "Sunlight requirements will appear here.";

    document.getElementById("fertilizerInfo").textContent =
        "Fertiliser recommendations will appear here.";

    document.getElementById("diseaseInfo").textContent =
        "Possible plant diseases will appear here.";
}


// 10. DISPLAY REMINDERS
function displayReminders() {
    const reminderList = document.getElementById("reminderList");
    const nextReminder = document.getElementById("nextReminder");

    if (plants.length === 0) {
        reminderList.innerHTML = "<p>No reminders yet.</p>";
        nextReminder.textContent = "Add a plant to receive reminders.";
        return;
    }

    reminderList.innerHTML = plants.map(plant => {
        if (plant.pendingCheck) {
            return `
                <div class="plant-item">
                    <h3>🔔 ${escapeHTML(plant.name)}</h3>
                    <p>It's time to check the soil!</p>

                    <button data-action="watered" data-id="${plant.id}">
                        💧 I watered it
                    </button>

                    <button data-action="snooze" data-id="${plant.id}">
                        🌱 Remind me tomorrow
                    </button>
                </div>
            `;
        }

        return `
            <div class="plant-item">
                <h3>🌿 ${escapeHTML(plant.name)}</h3>
                <p>Next soil check: ${new Date(plant.nextCheck).toLocaleString()}</p>
            </div>
        `;
    }).join("");

    const upcomingPlants = plants.filter(plant => !plant.pendingCheck);

    if (upcomingPlants.length === 0) {
        nextReminder.textContent = "All your plants need a soil check!";
    } else {
        const earliest = Math.min(
            ...upcomingPlants.map(plant => plant.nextCheck)
        );

        nextReminder.textContent =
            "Next reminder: " + new Date(earliest).toLocaleString();
    }
}


// 11. USER CONFIRMS WATERING
function confirmWatered(id) {
    const plant = plants.find(item => item.id === id);

    if (!plant) return;

    plant.pendingCheck = false;
    plant.nextCheck = Date.now() + plant.interval * 24 * 60 * 60 * 1000;

    savePlants();
    displayReminders();
}


// 12. REMIND AGAIN TOMORROW
function snoozeReminder(id) {
    const plant = plants.find(item => item.id === id);

    if (!plant) return;

    plant.pendingCheck = false;
    plant.nextCheck = Date.now() + 24 * 60 * 60 * 1000;

    savePlants();
    displayReminders();
}


// 13. SEND BROWSER NOTIFICATION
async function sendNotification(plant) {
    if (!("Notification" in window)) return;

    if (Notification.permission !== "granted") return;

    const message =
        `It's time to check the soil of your ${plant.name}!`;

    try {
        if (serviceWorkerRegistration) {
            await serviceWorkerRegistration.showNotification(
                "Leafy Plant Reminder 🌱",
                {
                    body: message,
                    tag: `leafy-${plant.id}`
                }
            );
        } else {
            new Notification("Leafy Plant Reminder 🌱", {
                body: message
            });
        }
    } catch (error) {
        console.error("Notification error:", error);
    }
}


// 14. CHECK AUTOMATIC REMINDERS
function checkReminders() {
    const now = Date.now();
    let newReminder = false;

    plants.forEach(plant => {
        if (!plant.pendingCheck && now >= plant.nextCheck) {
            plant.pendingCheck = true;
            newReminder = true;

            sendNotification(plant);
        }
    });

    if (newReminder) {
        savePlants();
        displayReminders();
    }
}


// 15. ENABLE NOTIFICATIONS
async function enableNotifications() {
    const status = document.getElementById("notificationStatus");

    if (!("Notification" in window)) {
        status.textContent = "Your browser does not support notifications.";
        return;
    }

    try {
        const permission = await Notification.requestPermission();

        if (permission !== "granted") {
            status.textContent = "Notification permission was not granted.";
            return;
        }

        status.textContent = "Notifications enabled successfully! 🌱🔔";

        await registerServiceWorker();

    } catch (error) {
        console.error("Notification setup error:", error);
        status.textContent = "Could not enable notifications.";
    }
}


// 16. REGISTER SERVICE WORKER
async function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) {
        return null;
    }

    try {
        serviceWorkerRegistration =
            await navigator.serviceWorker.register("./sw.js");

        console.log("Leafy service worker registered!");

        return serviceWorkerRegistration;

    } catch (error) {
        console.error("Service worker registration failed:", error);
        return null;
    }
}


// 17. PLANT IMAGE PREVIEW
const plantImage = document.getElementById("plantImage");

plantImage.addEventListener("change", function () {
    const file = this.files[0];

    if (!file) return;

    const resultBox = document.getElementById("scanResult");
    const imageURL = URL.createObjectURL(file);

    resultBox.innerHTML = `
        <p>Plant image uploaded successfully! 🌿</p>

        <img
            src="${imageURL}"
            alt="Uploaded plant"
            style="width:200px; max-width:100%; border-radius:12px;"
        >

        <p>Click Identify Plant to continue.</p>
    `;
});


// 18. IDENTIFY PLANT USING PLANTNET
document.getElementById("scanButton").addEventListener(
    "click",
    async function () {

        const imageInput = document.getElementById("plantImage");
        const resultBox = document.getElementById("scanResult");
        const file = imageInput.files[0];

        if (!file) {
            alert("Please upload a plant photo first!");
            return;
        }

        resultBox.innerHTML = "<p>🌱 Leafy is identifying your plant...</p>";

        const formData = new FormData();
        formData.append("plantImage", file);

        try {
            const response = await fetch(
                "https://leafy-plant-care-lake.vercel.app/api/identify",
                {
                    method: "POST",
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || "Plant identification failed.");
            }

            if (!data.plants || data.plants.length === 0) {
                resultBox.innerHTML =
                    "<p>No matching plant found. Try another photo.</p>";
                return;
            }

            resultBox.innerHTML = `
                <h3>🌿 Plant Identification Results</h3>

                ${data.plants.map(plant => {
                    const name = plant.commonNames?.[0] ||
                        plant.scientificName;

                    return `
                        <div class="plant-item">
                            <h3>${escapeHTML(
                                plant.commonNames?.join(", ") ||
                                plant.scientificName
                            )}</h3>

                            <p>
                                Scientific name:
                                ${escapeHTML(plant.scientificName)}
                            </p>

                            <p>
                                Confidence:
                                ${Number(plant.confidence).toFixed(2)}%
                            </p>

                            <button
                                class="use-plant-name"
                                data-name="${escapeHTML(name)}"
                            >
                                Add This Plant
                            </button>
                        </div>
                    `;
                }).join("")}
            `;

        } catch (error) {
            console.error("Plant identification error:", error);

            resultBox.innerHTML = `
                <p>⚠️ ${escapeHTML(error.message)}</p>
                <p>Please check whether your backend server is running.</p>
            `;
        }
    }
);


// 19. ADD IDENTIFIED PLANT TO LEAFY
document.getElementById("scanResult").addEventListener(
    "click",
    function (event) {

        const button = event.target.closest(".use-plant-name");

        if (!button) return;

        const plantName = button.dataset.name;

        document.getElementById("plantName").value = plantName;

        addPlant();
    }
);


// 20. HANDLE PLANT AND REMINDER BUTTONS

// 20. HANDLE PLANT AND REMINDER BUTTONS
document.addEventListener("click", function (event) {
    const button = event.target.closest("button[data-action]");

    if (!button) return;

    const id = Number(button.dataset.id);
    const action = button.dataset.action;

    if (action === "care") {
        const selectedPlant = plants.find(plant => plant.id === id);

        if (selectedPlant) {
            showPlantInformation(selectedPlant);
            document.querySelector(".plant-info").scrollIntoView({
                behavior: "smooth"
            });
        }
    }

    if (action === "remove") {
        removePlant(id);
    }

    if (action === "watered") {
        confirmWatered(id);
    }

    if (action === "snooze") {
        snoozeReminder(id);
    }
});



// 21. PREVENT HTML INJECTION
function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}


// 22. BUTTON EVENT LISTENERS
document.getElementById("addPlantButton").addEventListener(
    "click",
    addPlant
);

document.getElementById("enableNotifications").addEventListener(
    "click",
    enableNotifications
);


// 23. START LEAFY
displayPlants();
displayReminders();

if (plants.length > 0) {
    showPlantInformation(plants[0]);
}

registerServiceWorker();

// Check watering reminders every 30 seconds
checkReminders();
setInterval(checkReminders, 30000);

console.log("🌱 Leafy is ready!");
