
const API_BASE_URL = "http://127.0.0.1:5000";

async function apiRequest(endpoint, options = {}) {
    const config = {
        ...options,
        headers: {
            ...(options.headers || {})
        }
    };

    if (config.body instanceof FormData) {
        // Browser automatically sets multipart/form-data headers.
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
// AI CHAT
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
// ------------------------------------------

export async function createExam(details) {
    if (!details.subject || !details.exam_date) {
        throw new Error("Subject and exam date are required.");
    }

    return apiRequest("/api/exams", {
        method: "POST",
        body: {
            subject_name: details.subject,
            exam_date: details.exam_date,
            daily_hours: details.daily_hours ?? 2
        }
    });
}


// UPLOAD SYLLABUS PDF

export async function uploadSyllabusPdf(file) {
    if (!file) {
        throw new Error("Please select a syllabus PDF.");
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
        throw new Error("Please upload a PDF file.");
    }

    const formData = new FormData();
    formData.append("file", file);

    return apiRequest("/api/syllabus/upload-pdf", {
        method: "POST",
        body: formData
    });
}


// PARSE SYLLABUS

export async function parseSyllabus(extractedText) {
    if (!extractedText || !extractedText.trim()) {
        throw new Error("No syllabus text available for parsing.");
    }

    return apiRequest("/api/syllabus/parse", {
        method: "POST",
        body: {
            extracted_text: extractedText
        }
    });
}


// SAVE PARSED SYLLABUS

export async function saveParsedSyllabus(examId, units) {
    if (!examId || !Array.isArray(units) || units.length === 0) {
        throw new Error("Exam ID and syllabus units are required.");
    }

    return apiRequest("/api/syllabus/save-parsed", {
        method: "POST",
        body: {
            exam_id: examId,
            units: units
        }
    });
}


// GENERATE TIMETABLE

export async function generateTimetable(examId) {
    if (!examId) {
        throw new Error("Exam ID is required.");
    }

    return apiRequest(`/api/timetable/generate/${examId}`, {
        method: "POST"
    });
}


// GET TIMETABLE

export async function getTimetable(examId) {
    if (!examId) {
        throw new Error("Exam ID is required.");
    }

    return apiRequest(`/api/timetable/${examId}`);
}


// COMPATIBILITY FUNCTION

export async function generateStudyPlan(details) {
    const created = await createExam(details);

    return {
        success: true,
        exam: created.exam,
        message: "Exam created successfully. Upload and save your syllabus topics before generating the timetable."
    };
}


// ------------------------------------------
// AI FLASHCARDS
// ------------------------------------------

export function generateFlashcards(topic) {
    return apiRequest("/api/flashcards/generate", {
        method: "POST",
        body: { topic }
    });
}


// ------------------------------------------
// EXAM SIMULATOR
// ------------------------------------------

export function generateExamQuestions(topic, count = 10) {
    return apiRequest("/api/simulator/generate", {
        method: "POST",
        body: { topic, count }
    });
}


// ------------------------------------------
// DASHBOARD STATISTICS
// ------------------------------------------

export function getDashboardStats() {
    return apiRequest("/api/dashboard");
}


// ------------------------------------------
// ADAPTIVE LEARNING
// ------------------------------------------

export function getAdaptiveLearning() {
    return apiRequest("/api/adaptive-learning");
}


// ------------------------------------------
// STUDY ROOM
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


// ------------------------------------------
// FOCUS MODE API
// ------------------------------------------

// START FOCUS SESSION

export async function startFocusSession(details) {
    return apiRequest("/api/focus/start", {
        method: "POST",
        body: details
    });
}


// PAUSE FOCUS SESSION

export async function pauseFocusSession(sessionId) {
    return apiRequest(`/api/focus/${sessionId}/pause`, {
        method: "POST"
    });
}


// RESUME FOCUS SESSION

export async function resumeFocusSession(sessionId) {
    return apiRequest(`/api/focus/${sessionId}/resume`, {
        method: "POST"
    });
}


// COMPLETE FOCUS SESSION

export async function completeFocusSession(sessionId, elapsedSeconds) {
    return apiRequest(`/api/focus/${sessionId}/complete`, {
        method: "POST",
        body: {
            elapsed_seconds: elapsedSeconds
        }
    });
}


// ------------------------------------------
// EXPORTS
// ------------------------------------------

export { API_BASE_URL, apiRequest };
