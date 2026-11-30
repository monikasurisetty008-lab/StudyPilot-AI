import { chatWithAI, analyzeChatImage } from "./chat.js";
import { createStudyPlan, processSyllabus, parseSyllabus, saveTopics, generatePlan } from "./exam-prep.js";
import { createFlashcards } from "./flashcards.js";
import { startExam, submitExam, resetExam } from "./simulator.js";
import { startFocusTimer, startBreakTimer, pauseFocusTimer, resumeFocusTimer, stopFocusTimer } from "./focus.js";
import { createRoom, joinRoom, leaveRoom } from "./study-together.js";
/* =================================
   STUDYPILOT AI - INTERACTIONS
================================= */

// ELEMENTS

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

const dashboard = document.getElementById("dashboard");
const dashboardObserver = new MutationObserver(() => {
    console.log("DASHBOARD CLASS CHANGED:", dashboard.className);
    console.trace("CLASS CHANGE TRACE");
});

dashboardObserver.observe(dashboard, {
    attributes: true,
    attributeFilter: ["class"]
});
const moduleScreen = document.getElementById("moduleScreen");
const learnScreen = document.getElementById("learnScreen");

const headerTitle = document.getElementById("headerTitle");
const headerSubtitle = document.getElementById("headerSubtitle");

const moduleName = document.getElementById("moduleName");
const moduleText = document.getElementById("moduleText");
const moduleIcon = document.getElementById("moduleIcon");

const backButton = document.getElementById("backButton");
backButton.addEventListener("click", function () {
    console.log("BACK BUTTON CLICKED");
});

const themeToggle = document.getElementById("themeToggle");
const themeIcon = document.getElementById("themeIcon");

const chatInput = document.getElementById("chatInput");
const chatForm = document.getElementById("chatForm");
const chatMessages = document.getElementById("chatMessages");
const chatWelcome = document.getElementById("chatWelcome");

const historyList = document.getElementById("historyList");
const newChatBtn = document.getElementById("newChatBtn");
const clearHistoryBtn = document.getElementById("clearHistoryBtn");

const imageInput = document.getElementById("imageInput");
const imagePreview = document.getElementById("imagePreview");
const previewImage = document.getElementById("previewImage");
const removeImageBtn = document.getElementById("removeImageBtn");

const micBtn = document.getElementById("micBtn");


// MODULE DATA

const moduleData = {

    "Dashboard": {
        description: "Your learning overview",
        icon: "fa-house"
    },

    "Learn Anything": {
        description: "Explore concepts, understand topics, discover examples and practise through quizzes.",
        icon: "fa-brain"
    },

    "Smart Exam Prep": {
        description: "Create personalised exam preparation plans.",
        icon: "fa-calendar-days"
    },

    "Focus Mode": {
        description: "Build focus habits with study timers and breaks.",
        icon: "fa-stopwatch"
    },

    "Revision Cards": {
        description: "Review concepts through flashcards.",
        icon: "fa-layer-group"
    },

    "Exam Simulator": {
        description: "Practise timed exams and review your results.",
        icon: "fa-file-circle-check"
    },

    "Study Together": {
        description: "Create study rooms and study with friends.",
        icon: "fa-users"
    },

    "Adaptive Learning": {
        description: "Discover your learning patterns and strengths.",
        icon: "fa-chart-line"
    }

};


// THEME

function applyTheme(theme) {

    document.body.classList.toggle("dark", theme === "dark");

    themeIcon.className = theme === "dark"
        ? "fa-solid fa-sun"
        : "fa-solid fa-moon";

    themeToggle.title = theme === "dark"
        ? "Switch to light mode"
        : "Switch to dark mode";

}

const savedTheme = localStorage.getItem("studypilot-theme") || "light";

applyTheme(savedTheme);

themeToggle.addEventListener("click", function() {

    const newTheme = document.body.classList.contains("dark")
        ? "light"
        : "dark";

    localStorage.setItem("studypilot-theme", newTheme);

    applyTheme(newTheme);

});


// DASHBOARD

function showDashboard() {
    console.log("DASHBOARD FUNCTION CALLED");
    console.trace();
    alert("showDashboard() was called");
    console.error("DASHBOARD MADE VISIBLE");
    console.trace("WHO MADE DASHBOARD VISIBLE");
    dashboard.classList.remove("hidden");
    learnScreen.classList.add("hidden");
    moduleScreen.classList.add("hidden");

    headerTitle.textContent = "Dashboard";
    headerSubtitle.textContent = "Your learning overview";

    document.querySelectorAll(".nav-item").forEach(item => {

        item.classList.remove("active");

        if (item.dataset.page === "Dashboard") {
            item.classList.add("active");
        }

    });

    sidebar.classList.remove("open");

}


// OTHER MODULES

function openModule(name) {

    if (name === "Dashboard") {
        showDashboard();
        return;
    }

    if (name === "Learn Anything") {
        openLearnAnything();
        return;
    }

    const data = moduleData[name];

    if (!data) return;

    dashboard.classList.add("hidden");
    learnScreen.classList.add("hidden");
    moduleScreen.classList.remove("hidden");

    moduleName.textContent = name;
    moduleText.textContent = data.description;

    moduleIcon.innerHTML =
        `<i class="fa-solid ${data.icon}"></i>`;

    headerTitle.textContent = name;
    headerSubtitle.textContent = "Your personalised learning space";

    updateActiveNavigation(name);

    sidebar.classList.remove("open");
    renderModuleContent(name);
}
// MODULE CONTENT RENDERING

function renderModuleContent(name) {

    let moduleContent = document.getElementById("moduleContent");

    if (!moduleContent) {
        moduleContent = document.createElement("div");
        moduleContent.id = "moduleContent";
        moduleScreen.appendChild(moduleContent);
    }

    moduleContent.innerHTML = "";

    switch (name) {

                case "Smart Exam Prep":

    moduleContent.innerHTML = `
        <div class="module-card">
            <h2>Create your study plan</h2>
            <p>Enter your exam details to get started.</p>

            <input type="text" id="examSubject" placeholder="Subject name">
            <input type="date" id="examDate">
            <input type="number" id="dailyStudyHours" placeholder="Daily study hours" min="1" max="24">

            <h3>Upload your syllabus</h3>
            <input type="file" id="syllabusFile" accept=".pdf">
            <p id="syllabusFileName">No syllabus uploaded.</p>

            <h3>Review topics</h3>
            <textarea id="examTopics" placeholder="Enter your syllabus topics here..." rows="6"></textarea>

            <button id="generatePlanBtn" type="button">Generate Study Plan</button>

            <div id="examPlanResult"></div>
        </div>
    `;

    document.getElementById("syllabusFile").addEventListener("change", (event) => {
        const file = event.target.files[0];
        const fileName = document.getElementById("syllabusFileName");

        if (file) {
            if (file.type !== "application/pdf") {
                fileName.textContent = "Please select a PDF file.";
                event.target.value = "";
                return;
            }

            fileName.textContent = `Selected: ${file.name}`;
        }
    });

    document.getElementById("generatePlanBtn").addEventListener("click", async (event) => {
        event.preventDefault();
        event.stopPropagation();
        const subject = document.getElementById("examSubject").value.trim();
        const examDate = document.getElementById("examDate").value;
        const dailyStudyHours = Number(document.getElementById("dailyStudyHours").value);
        const topics = document.getElementById("examTopics").value.trim();
        const syllabusFile = document.getElementById("syllabusFile").files[0];
        const result = document.getElementById("examPlanResult");

        if (!subject || !examDate || !dailyStudyHours) {
            result.textContent = "Please fill in all exam details.";
            return;
        }

        if (!syllabusFile && !topics) {
            result.textContent = "Please upload your syllabus PDF or enter topics.";
            return;
        }

        result.textContent = "Processing syllabus and generating timetable...";

        try {

            // Step 1: Create exam
            const exam = await createStudyPlan({
                subject,
                examDate,
                dailyStudyHours
            });

            const examId = exam.id || exam.exam_id;

            if (!examId) {
                throw new Error("Exam ID was not returned by the backend.");
            }

            // Step 2: Process syllabus
            let parsed;

            if (syllabusFile) {
                parsed = await processSyllabus(syllabusFile);
            } else {
                parsed = await parseSyllabus(topics);
            }

            const units = parsed.units || [];

            if (!units.length) {
                throw new Error("No syllabus topics were extracted.");
            }

            // Step 3: Display extracted topics
            document.getElementById("examTopics").value =
                units.map(unit =>
                    `${unit.unit_name || unit.name || "Unit"}:\n${(unit.topics || []).join("\n")}`
                ).join("\n\n");

           // Step 4: Save topics
result.textContent = "Saving syllabus topics...";

await saveTopics(examId, units);

result.textContent = "Topics saved! Starting timetable generation...";

// Step 5: Generate timetable
console.log("REACHED BEFORE GENERATE PLAN");
console.log("STEP A: BEFORE GENERATE PLAN");

const timetable = await generatePlan(examId);

console.log("STEP B: AFTER GENERATE PLAN", timetable);
console.log("REACHED AFTER GENERATE PLAN", timetable);


const oldOverlay = document.getElementById("studyPlanOverlay");
if (oldOverlay) oldOverlay.remove();

const overlay = document.createElement("div");
overlay.id = "studyPlanOverlay";

overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 999999;
    background: #f5f7fb;
    padding: 30px;
    overflow-y: auto;
`;

overlay.innerHTML = `
    <div style="
        max-width: 900px;
        margin: 20px auto;
        background: white;
        padding: 30px;
        border-radius: 16px;
        box-shadow: 0 4px 20px rgba(0,0,0,0.1);
    ">
        <h2 style="color:#2563eb;">Study Plan Generated Successfully!</h2>
        <p>Your personalised timetable is ready.</p>
        <button id="closeStudyPlan" style="
            padding: 10px 20px;
            background: #2563eb;
            color: white;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            margin: 15px 0;
        ">Back to Dashboard</button>
        <pre id="studyPlanData" style="
            white-space: pre-wrap;
            overflow-wrap: anywhere;
            background: #f1f5f9;
            padding: 20px;
            border-radius: 10px;
        "></pre>
    </div>
`;

document.body.appendChild(overlay);
alert("OVERLAY CREATED");
document.getElementById("studyPlanData").textContent =
    JSON.stringify(timetable, null, 2);

document.getElementById("closeStudyPlan").addEventListener("click", () => {
    overlay.remove();
});

        } catch (error) {

            result.textContent = error.message || "Unable to generate study plan.";
            console.error("Smart Exam Prep error:", error);

        }
    });

    break;

       case "Revision Cards":
        moduleContent.innerHTML = `
    
        <div class="module-card">
            
                <div class="module-card">
                    <h2>Revision Cards</h2>
                    <input type="text" id="flashcardTopic" placeholder="Enter topic">
                    <button id="createFlashcardsBtn">Create Flashcards</button>
                    <div id="flashcardsResult"></div>
                </div>
            `;

            document.getElementById("createFlashcardsBtn").addEventListener("click", async () => {
                const topic = document.getElementById("flashcardTopic").value.trim();
                const result = document.getElementById("flashcardsResult");

                if (!topic) {
                    result.textContent = "Please enter a topic.";
                    return;
                }

                result.textContent = "Creating flashcards...";

                try {
                    const cards = await createFlashcards(topic);
                    result.textContent = typeof cards === "string" ? cards : JSON.stringify(cards, null, 2);
                } catch (error) {
                    result.textContent = "Unable to create flashcards.";
                    console.error(error);
                }
            });

            break;

       case "Focus Mode":

    moduleContent.innerHTML = `
        <div class="module-card">
            <h2>Focus Mode</h2>
            <p>Stay focused and manage your study sessions.</p>

            <input type="text" id="focusSubject"
                placeholder="Enter subject"
                value="General Study">

            <input type="number" id="focusMinutes"
                placeholder="Minutes"
                value="25" min="1">

            <h2 id="focusTimerDisplay">25:00</h2>

            <button id="startFocusBtn">Start Focus</button>
            <button id="pauseFocusBtn">Pause</button>
            <button id="resumeFocusBtn">Resume</button>
            <button id="stopFocusBtn">Stop</button>
            <button id="shortBreakBtn">Short Break (5 min)</button>
            <button id="longBreakBtn">Long Break (15 min)</button>

            <div id="focusResult"></div>
        </div>
    `;

    const timerDisplay = document.getElementById("focusTimerDisplay");
    const resultDisplay = document.getElementById("focusResult");

    function updateTimer(seconds) {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;

        timerDisplay.textContent =
            `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }

    function completedMessage() {
        resultDisplay.textContent = "Focus session completed!";
    }

    document.getElementById("startFocusBtn").addEventListener("click", async () => {

        const minutes = Number(document.getElementById("focusMinutes").value);
        const subject = document.getElementById("focusSubject").value.trim();

        if (!minutes || minutes < 1 || !subject) {
            resultDisplay.textContent = "Enter a valid subject and duration.";
            return;
        }

        try {
            resultDisplay.textContent = "Starting focus session...";

            await startFocusTimer(
                minutes,
                updateTimer,
                completedMessage,
                subject
            );

            resultDisplay.textContent = "Focus session started!";

        } catch (error) {
            resultDisplay.textContent = error.message;
        }
    });

    document.getElementById("pauseFocusBtn").addEventListener("click", async () => {
        await pauseFocusTimer();
        resultDisplay.textContent = "Timer paused.";
    });

    document.getElementById("resumeFocusBtn").addEventListener("click", async () => {

        try {
            await resumeFocusTimer(updateTimer, completedMessage);
            resultDisplay.textContent = "Resume requested.";
        } catch (error) {
            resultDisplay.textContent = error.message;
        }
    });

    document.getElementById("stopFocusBtn").addEventListener("click", () => {
        stopFocusTimer();
        timerDisplay.textContent = "00:00";
        resultDisplay.textContent = "Timer stopped locally.";
    });

    break;

        case "Exam Simulator":

            moduleContent.innerHTML = `
                <div class="module-card">
                    <h2>Exam Simulator</h2>
                    <p>Start a practice exam.</p>
                    <button id="startExamBtn">Start Exam</button>
                    <div id="examSimulatorResult"></div>
                </div>
            `;

            document.getElementById("startExamBtn").addEventListener("click", async () => {
                const result = document.getElementById("examSimulatorResult");
                result.textContent = "Starting exam...";

                try {
                    const exam = await startExam("General Knowledge", 10);
                    result.textContent = typeof exam === "string" ? exam : JSON.stringify(exam, null, 2);
                } catch (error) {
                    result.textContent = "Unable to start exam.";
                    console.error(error);
                }
            });

            break;

        case "Study Together":

            moduleContent.innerHTML = `
                <div class="module-card">
                    <h2>Study Together</h2>
                    <input type="text" id="studyRoomName" placeholder="Enter room name">
                    <button id="createStudyRoomBtn">Create Room</button>
                    <button id="joinStudyRoomBtn">Join Room</button>
                    <button id="leaveStudyRoomBtn">Leave Room</button>
                    <div id="studyRoomResult"></div>
                </div>
            `;

            document.getElementById("createStudyRoomBtn").addEventListener("click", async () => {
                const roomName = document.getElementById("studyRoomName").value.trim();
                const result = document.getElementById("studyRoomResult");

                if (!roomName) {
                    result.textContent = "Please enter a room name.";
                    return;
                }

                try {
                    const room = await createRoom(roomName);
                    result.textContent = typeof room === "string" ? room : JSON.stringify(room, null, 2);
                } catch (error) {
                    result.textContent = "Unable to create room.";
                    console.error(error);
                }
            });

            document.getElementById("joinStudyRoomBtn").addEventListener("click", async () => {
                const roomName = document.getElementById("studyRoomName").value.trim();
                const result = document.getElementById("studyRoomResult");

                if (!roomName) {
                    result.textContent = "Please enter a room name.";
                    return;
                }

                try {
                    const room = await joinRoom(roomName);
                    result.textContent = typeof room === "string" ? room : JSON.stringify(room, null, 2);
                } catch (error) {
                    result.textContent = "Unable to join room.";
                    console.error(error);
                }
            });

            document.getElementById("leaveStudyRoomBtn").addEventListener("click", async () => {
                const result = document.getElementById("studyRoomResult");

                try {
                    const response = await leaveRoom();
                    result.textContent = typeof response === "string" ? response : JSON.stringify(response, null, 2);
                } catch (error) {
                    result.textContent = "Unable to leave room.";
                    console.error(error);
                }
            });

            break;

        case "Adaptive Learning":

            moduleContent.innerHTML = `
                <div class="module-card">
                    <h2>Adaptive Learning</h2>
                    <p>Adaptive learning insights will be connected here.</p>
                </div>
            `;

            break;

        default:

            moduleContent.innerHTML = `
                <div class="module-card">
                    <h2>${name}</h2>
                    <p>Explore this learning module.</p>
                </div>
            `;
    }
}
// NAVIGATION

function updateActiveNavigation(name) {

    document.querySelectorAll(".nav-item").forEach(item => {

        item.classList.remove("active");

        if (item.dataset.page === name) {
            item.classList.add("active");
        }

    });

}


// LEARN ANYTHING

function openLearnAnything() {
    console.log("OPEN LEARN ANYTHING CALLED");
    dashboard.classList.add("hidden");
    moduleScreen.classList.add("hidden");
    learnScreen.classList.remove("hidden");

    headerTitle.textContent = "Learn Anything";
    headerSubtitle.textContent = "Ask, explore and understand";

    updateActiveNavigation("Learn Anything");

    sidebar.classList.remove("open");

    renderHistory();

}


// NAVIGATION EVENTS

document.querySelectorAll(".nav-item").forEach(item => {

    item.addEventListener("click", function(event) {

        event.preventDefault();

        openModule(this.dataset.page);

    });

});


document.querySelectorAll(".tool-card").forEach(card => {

    card.addEventListener("click", function() {

        openModule(this.dataset.module);

    });

});


document.querySelectorAll("[data-target]").forEach(button => {

    button.addEventListener("click", function() {

        openModule(this.dataset.target);

    });

});


backButton.addEventListener("click", showDashboard);


menuToggle.addEventListener("click", function() {

    sidebar.classList.toggle("open");

});


// DATE

const dateElement = document.getElementById("todayDate");

if (dateElement) {

    dateElement.textContent = new Date().toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

}


// CHART

const chartElement = document.getElementById("activityChart");

if (chartElement && typeof Chart !== "undefined") {

    new Chart(chartElement, {

        type: "bar",

        data: {

            labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],

            datasets: [{

                label: "Study hours",

                data: [1.5, 2, 1, 2.5, 1.8, 2.2, 1.5],

                backgroundColor: "#8978E9",

                hoverBackgroundColor: "#6D5DCE",

                borderRadius: 7,

                barThickness: 23

            }]

        },

        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {
                    display: false
                }

            },

            scales: {

                y: {

                    beginAtZero: true,

                    max: 4,

                    ticks: {
                        stepSize: 1,
                        color: "#9293A7"
                    },

                    grid: {
                        color: "#EDEDF3"
                    }

                },

                x: {

                    ticks: {
                        color: "#9293A7"
                    },

                    grid: {
                        display: false
                    }

                }

            }

        }

    });

}


// CHAT HISTORY STORAGE

const HISTORY_KEY = "studypilot-chat-history";

let chats = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");

let currentChatId = null;

let selectedImage = null;


function saveChats() {

    localStorage.setItem(HISTORY_KEY, JSON.stringify(chats));

}


function createChat() {

    const chat = {

        id: Date.now().toString(),

        title: "New conversation",

        messages: [],

        createdAt: new Date().toISOString()

    };

    chats.unshift(chat);

    currentChatId = chat.id;

    saveChats();

    renderHistory();

    displayChat(chat);

    return chat;

}


function getCurrentChat() {

    return chats.find(chat => chat.id === currentChatId);

}


// DISPLAY CHAT

function displayChat(chat) {

    chatMessages.innerHTML = "";

    chatMessages.classList.add("visible");

    chatWelcome.classList.add("hidden");

    if (!chat) {

        chatMessages.classList.remove("visible");
        chatWelcome.classList.remove("hidden");

        return;

    }

    chat.messages.forEach(message => {

        addMessageToScreen(message, false);

    });

    chatMessages.scrollTop = chatMessages.scrollHeight;

}


function addMessageToScreen(message, scroll = true) {

    const messageElement = document.createElement("div");

    messageElement.className = `message ${message.role}`;

    const avatar = document.createElement("div");

    avatar.className = "message-avatar";

    avatar.innerHTML = message.role === "user"
        ? '<i class="fa-solid fa-user"></i>'
        : '<i class="fa-solid fa-sparkles"></i>';

    const content = document.createElement("div");

    content.className = "message-content";

    if (message.image) {

        const img = document.createElement("img");

        img.src = message.image;

        img.className = "message-image";

        img.alt = "Uploaded image";

        content.appendChild(img);

    }

    if (message.text) {

        const textElement = document.createElement("div");

        textElement.textContent = message.text;

        content.appendChild(textElement);

    }

    messageElement.appendChild(avatar);

    messageElement.appendChild(content);

    chatMessages.appendChild(messageElement);

    if (scroll) {

        chatMessages.scrollTop = chatMessages.scrollHeight;

    }

}


// HISTORY LIST

function renderHistory() {

    historyList.innerHTML = "";

    if (chats.length === 0) {

        const empty = document.createElement("div");

        empty.className = "history-empty";

        empty.textContent = "Your conversations will appear here.";

        historyList.appendChild(empty);

        return;

    }

    chats.forEach(chat => {

        const item = document.createElement("div");

        item.className = "history-item";

        if (chat.id === currentChatId) {

            item.classList.add("selected");

        }

        const title = document.createElement("span");

        title.className = "history-item-title";

        title.textContent = chat.title;

        title.title = chat.title;

        title.addEventListener("click", function() {

            currentChatId = chat.id;

            displayChat(chat);

            renderHistory();

        });

        const deleteBtn = document.createElement("button");

        deleteBtn.className = "history-delete";

        deleteBtn.innerHTML = '<i class="fa-solid fa-trash"></i>';

        deleteBtn.title = "Delete conversation";

        deleteBtn.addEventListener("click", function(event) {

            event.stopPropagation();

            deleteChat(chat.id);

        });

        item.appendChild(title);

        item.appendChild(deleteBtn);

        historyList.appendChild(item);

    });

}


function deleteChat(id) {

    chats = chats.filter(chat => chat.id !== id);

    if (currentChatId === id) {

        currentChatId = null;

        chatMessages.innerHTML = "";

        chatMessages.classList.remove("visible");

        chatWelcome.classList.remove("hidden");

    }

    saveChats();

    renderHistory();

}


clearHistoryBtn.addEventListener("click", function() {

    if (chats.length === 0) return;

    const confirmed = confirm("Delete all saved conversations?");

    if (!confirmed) return;

    chats = [];

    currentChatId = null;

    saveChats();

    renderHistory();

    displayChat(null);

});


newChatBtn.addEventListener("click", function() {

    currentChatId = null;

    chatMessages.innerHTML = "";

    chatMessages.classList.remove("visible");

    chatWelcome.classList.remove("hidden");

    selectedImage = null;

    imagePreview.classList.add("hidden");

    chatInput.value = "";

    imageInput.value = "";

    previewImage.src = "";

    renderHistory();

});


// SUGGESTIONS

document.querySelectorAll(".suggestion").forEach(button => {

    button.addEventListener("click", function() {

        chatInput.value = this.dataset.suggestion;

        chatInput.focus();

    });

});


// IMAGE INPUT

imageInput.addEventListener("change", function() {

    const file = this.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {

        alert("Please choose an image file.");

        this.value = "";

        return;

    }

    if (file.size > 5 * 1024 * 1024) {

        alert("Please select an image smaller than 5 MB.");

        this.value = "";

        return;

    }

    const reader = new FileReader();

    reader.onload = function(event) {

        selectedImage = event.target.result;

        previewImage.src = selectedImage;

        imagePreview.classList.remove("hidden");

    };

    reader.readAsDataURL(file);

});


removeImageBtn.addEventListener("click", function() {

    selectedImage = null;

    imageInput.value = "";

    imagePreview.classList.add("hidden");

    previewImage.src = "";

});


// SEND MESSAGE - AI INTEGRATION

chatForm.addEventListener("submit", function(event) {

    event.preventDefault();

    sendMessage();

});


async function sendMessage() {

    const text = chatInput.value.trim();

    const imageFile = imageInput.files[0] || null;

    if (!text && !imageFile) return;

    let chat = getCurrentChat();

    if (!chat) {

        chat = createChat();

    }

    const userMessage = {

        role: "user",

        text: text,

        image: selectedImage

    };

    chat.messages.push(userMessage);

    if (chat.messages.length === 1) {

        chat.title = text
            ? text.substring(0, 35)
            : "Image question";

    }

    saveChats();

    displayChat(chat);

    // Clear input after saving user message

    chatInput.value = "";

    selectedImage = null;

    imageInput.value = "";

    imagePreview.classList.add("hidden");

    previewImage.src = "";

    renderHistory();

    // Loading message

    const loadingMessage = {

        role: "assistant",

        text: "Thinking..."

    };

    chat.messages.push(loadingMessage);

    displayChat(chat);

    saveChats();

    try {

        let aiReply;

        // IMAGE AI

        if (imageFile) {

            aiReply = await analyzeChatImage(imageFile, text);

        }

        // TEXT AI

        else {

            const history = chat.messages
                .filter(message => message.text && (message.role === "user" || message.role === "assistant"))
                .slice(0, -2)
                .map(message => ({ role: message.role, content: message.text }));

            aiReply = await chatWithAI(text, history);

        }

        // Replace loading message

        const currentChat = chats.find(c => c.id === chat.id);

        if (!currentChat) return;

        const lastMessage = currentChat.messages[currentChat.messages.length - 1];

        if (lastMessage && lastMessage.text === "Thinking...") {

            lastMessage.text = aiReply || "No response received.";

        } else {

            currentChat.messages.push({

                role: "assistant",

                text: aiReply || "No response received."

            });

        }

        saveChats();

        displayChat(currentChat);

    }

    catch (error) {

        console.error("AI integration error:", error);

        const currentChat = chats.find(c => c.id === chat.id);

        if (!currentChat) return;

        const lastMessage = currentChat.messages[currentChat.messages.length - 1];

        if (lastMessage && lastMessage.text === "Thinking...") {

            lastMessage.text = "Unable to get a response. Please try again.";

        }

        saveChats();

        displayChat(currentChat);

    }

}


// MICROPHONE

const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRecognition) {

    micBtn.title = "Speech recognition is not supported in this browser";

}

micBtn.addEventListener("click", function() {

    if (!SpeechRecognition) {

        alert("Voice input is not supported in this browser. Try a supported browser.");

        return;

    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-IN";

    recognition.continuous = false;

    recognition.interimResults = false;

    micBtn.classList.add("listening");

    recognition.onresult = function(event) {

        const transcript = event.results[0][0].transcript;

        chatInput.value += (chatInput.value ? " " : "") + transcript;

    };

    recognition.onerror = function(event) {

        console.log("Speech recognition error:", event.error);

    };

    recognition.onend = function() {

        micBtn.classList.remove("listening");

    };

    try {

        recognition.start();

    } catch (error) {

        micBtn.classList.remove("listening");

        console.log(error);

    }

});


// INITIAL STATE

renderHistory();

// ------------------------------
// FOCUS MODE API
// ------------------------------

export async function startFocusSession(details) {
    return apiRequest("/api/focus/start", {
        method: "POST",
        body: details
    });
}

export async function pauseFocusSession(sessionId) {
    return apiRequest(`/api/focus/${sessionId}/pause`, {
        method: "POST"
    });
}

export async function resumeFocusSession(sessionId) {
    return apiRequest(`/api/focus/${sessionId}/resume`, {
        method: "POST"
    });
}

export async function completeFocusSession(sessionId, elapsedSeconds) {
    return apiRequest(`/api/focus/${sessionId}/complete`, {
        method: "POST",
        body: {
            elapsed_seconds: elapsedSeconds
        }
    });
}