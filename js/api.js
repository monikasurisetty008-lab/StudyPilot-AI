const API_BASE_URL = "http://localhost:5000";

async function apiRequest(endpoint, options = {}) {
    const config = {
        ...options,
        headers: {
            ...(options.headers || {})
        }
    };

    if (config.body instanceof FormData) {
        // Browser automatically sets Content-Type
    } else if (config.body && typeof config.body !== "string") {
        config.headers["Content-Type"] = "application/json";
        config.body = JSON.stringify(config.body);
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);

    const contentType = response.headers.get("content-type");
    let data;

    if (contentType && contentType.includes("application/json")) {
        data = await response.json();
    } else {
        data = await response.text();
    }

    if (!response.ok) {
        const message =
            typeof data === "object" && data !== null
                ? data.message || data.error
                : data;

        throw new Error(message || `Request failed: ${response.status}`);
    }

    return data;
}


// ------------------------------------------
// AI CHAT - Connected to /api/learn
// ------------------------------------------

export async function sendChatMessage(message, history = []) {

    const data = await apiRequest("/api/learn", {
        method: "POST",
        body: {
            topic: message,
            level: "Beginner"
        }
    });

    const parts = [];

    if (data.explanation) {
        parts.push(data.explanation);
    }

    if (Array.isArray(data.key_points) && data.key_points.length) {
        parts.push(
            "Key Points:\n" +
            data.key_points.map((point, index) =>
                `${index + 1}. ${point}`
            ).join("\n")
        );
    }

    if (Array.isArray(data.examples) && data.examples.length) {
        parts.push(
            "Examples:\n" +
            data.examples.map((example, index) =>
                `${index + 1}. ${example}`
            ).join("\n")
        );
    }

    if (data.flowchart) {
        parts.push("Flowchart:\n" + data.flowchart);
    }

    return {
        ...data,
        reply: parts.join("\n\n") || data.message || "No response received."
    };
}


// ------------------------------------------
// IMAGE ANALYSIS
// Backend endpoint not implemented yet
// ------------------------------------------

export function sendImageForAnalysis(file, prompt = "") {

    const formData = new FormData();

    formData.append("image", file);
    formData.append("prompt", prompt);

    return apiRequest("/api/image", {
        method: "POST",
        body: formData
    });
}


// ------------------------------------------
// SMART EXAM PREPARATION
// Existing endpoint integration will be updated
// ------------------------------------------

export function generateStudyPlan(details) {

    return apiRequest("/api/exam-prep", {
        method: "POST",
        body: details
    });
}


// ------------------------------------------
// AI FLASHCARDS
// Backend endpoint not implemented yet
// ------------------------------------------

export function generateFlashcards(topic) {

    return apiRequest("/api/flashcards/generate", {
        method: "POST",
        body: { topic }
    });
}


// ------------------------------------------
// EXAM SIMULATOR
// Backend endpoint not implemented yet
// ------------------------------------------

export function generateExamQuestions(topic, count = 10) {

    return apiRequest("/api/simulator/generate", {
        method: "POST",
        body: { topic, count }
    });
}


// ------------------------------------------
// DASHBOARD STATISTICS
// Backend endpoint not implemented yet
// ------------------------------------------

export function getDashboardStats() {

    return apiRequest("/api/dashboard");
}


// ------------------------------------------
// ADAPTIVE LEARNING
// Backend endpoint not implemented yet
// ------------------------------------------

export function getAdaptiveLearning() {

    return apiRequest("/api/adaptive-learning");
}


// ------------------------------------------
// STUDY ROOM
// Backend endpoints not implemented yet
// ------------------------------------------

export function createStudyRoom(roomName) {

    return apiRequest("/api/rooms/create", {
        method: "POST",
        body: { roomName }
    });
}


export function joinStudyRoom(roomCode) {

    return apiRequest("/api/rooms/join", {
        method: "POST",
        body: { roomCode }
    });
}


export { API_BASE_URL, apiRequest };