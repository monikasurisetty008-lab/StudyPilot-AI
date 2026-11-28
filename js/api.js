
const API_BASE_URL = "http://localhost:5000";

async function apiRequest(endpoint, options = {}) {
    const config = {
        ...options,
        headers: {
            ...(options.headers || {})
        }
    };

        if (config.body instanceof FormData) {
        // Browser automatically sets Content-Type and multipart boundary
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

// AI Chat
export function sendChatMessage(message, history = []) {
    return apiRequest("/api/chat", {
        method: "POST",
        body: { message, history }
    });
}

// Image Analysis
export function sendImageForAnalysis(file, prompt = "") {
    const formData = new FormData();
    formData.append("image", file);
    formData.append("prompt", prompt);

    return apiRequest("/api/image", {
        method: "POST",
        body: formData
    });
}

// Smart Exam Preparation
export function generateStudyPlan(details) {
    return apiRequest("/api/exam-prep", {
        method: "POST",
        body: details
    });
}

// AI Flashcards
export function generateFlashcards(topic) {
    return apiRequest("/api/flashcards/generate", {
        method: "POST",
        body: { topic }
    });
}

// Exam Simulator
export function generateExamQuestions(topic, count = 10) {
    return apiRequest("/api/simulator/generate", {
        method: "POST",
        body: { topic, count }
    });
}

// Dashboard Statistics
export function getDashboardStats() {
    return apiRequest("/api/dashboard");
}

// Adaptive Learning
export function getAdaptiveLearning() {
    return apiRequest("/api/adaptive-learning");
}

// Create Study Room
export function createStudyRoom(roomName) {
    return apiRequest("/api/rooms/create", {
        method: "POST",
        body: { roomName }
    });
}

// Join Study Room
export function joinStudyRoom(roomCode) {
    return apiRequest("/api/rooms/join", {
        method: "POST",
        body: { roomCode }
    });
}

export { API_BASE_URL, apiRequest };