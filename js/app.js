
/* =================================
   STUDYPILOT AI - INTERACTIONS
================================= */

// ELEMENTS

const sidebar = document.getElementById("sidebar");
const menuToggle = document.getElementById("menuToggle");

const dashboard = document.getElementById("dashboard");
const moduleScreen = document.getElementById("moduleScreen");
const learnScreen = document.getElementById("learnScreen");

const headerTitle = document.getElementById("headerTitle");
const headerSubtitle = document.getElementById("headerSubtitle");

const moduleName = document.getElementById("moduleName");
const moduleText = document.getElementById("moduleText");
const moduleIcon = document.getElementById("moduleIcon");

const backButton = document.getElementById("backButton");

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

dateElement.textContent = new Date().toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
});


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


// SEND MESSAGE

chatForm.addEventListener("submit", function(event) {

    event.preventDefault();

    sendMessage();

});


function sendMessage() {

    const text = chatInput.value.trim();

    if (!text && !selectedImage) return;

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

    // Temporary frontend response until backend integration

    const temporaryReply = {

        role: "assistant",

        text: "Your question has been added to this conversation. AI response generation will be connected through the backend API in the next integration step."

    };

    chat.messages.push(temporaryReply);

    saveChats();

    displayChat(chat);

    chatInput.value = "";

    selectedImage = null;

    imageInput.value = "";

    imagePreview.classList.add("hidden");

    previewImage.src = "";

    renderHistory();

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