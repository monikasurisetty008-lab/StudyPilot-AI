import {
    startFocusSession,
    pauseFocusSession,
    resumeFocusSession,
    completeFocusSession
} from "./api.js";

let timerInterval = null;
let remainingSeconds = 0;
let isRunning = false;
let activeSessionId = null;
let totalDurationSeconds = 0;

// ------------------------------
// START FOCUS TIMER
// ------------------------------

export async function startFocusTimer(
    minutes,
    onTick = null,
    onComplete = null,
    subject = "General Study"
) {
    stopFocusTimer();

    if (!Number.isFinite(minutes) || minutes <= 0) {
        throw new Error("Please enter a valid duration.");
    }

    totalDurationSeconds = minutes * 60;
    remainingSeconds = totalDurationSeconds;

    try {
        const session = await startFocusSession({
            subject: subject,
            duration_seconds: totalDurationSeconds,
            dnd_enabled: false,
            session_type: "focus"
        });

        activeSessionId = session.session_id;
        isRunning = true;

        if (onTick) {
            onTick(remainingSeconds);
        }

        timerInterval = setInterval(() => {
            remainingSeconds--;

            if (onTick) {
                onTick(remainingSeconds);
            }

            if (remainingSeconds <= 0) {
                finishFocusTimer(onComplete);
            }
        }, 1000);

    } catch (error) {
        console.error("Focus session start error:", error);
        stopFocusTimer();
        throw error;
    }
}

// ------------------------------
// FINISH FOCUS TIMER
// ------------------------------

async function finishFocusTimer(onComplete = null) {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    isRunning = false;

    if (activeSessionId === null) {
        return;
    }

    try {
        const result = await completeFocusSession(
            activeSessionId,
            totalDurationSeconds
        );

        if (onComplete) {
            onComplete(result);
        }

    } catch (error) {
        console.error("Session completion error:", error);
    }
}

// ------------------------------
// PAUSE FOCUS TIMER
// ------------------------------

export async function pauseFocusTimer() {
    if (timerInterval === null || !isRunning) {
        return;
    }

    clearInterval(timerInterval);
    timerInterval = null;
    isRunning = false;

    if (activeSessionId !== null) {
        try {
            await pauseFocusSession(activeSessionId);
        } catch (error) {
            console.error("Pause session error:", error);
        }
    }
}

// ------------------------------
// RESUME FOCUS TIMER
// ------------------------------

export async function resumeFocusTimer(
    onTick = null,
    onComplete = null
) {
    if (isRunning || remainingSeconds <= 0) {
        return;
    }

    if (activeSessionId !== null) {
        try {
            await resumeFocusSession(activeSessionId);
        } catch (error) {
            console.error("Resume session error:", error);
            return;
        }
    }

    isRunning = true;

    timerInterval = setInterval(() => {
        remainingSeconds--;

        if (onTick) {
            onTick(remainingSeconds);
        }

        if (remainingSeconds <= 0) {
            finishFocusTimer(onComplete);
        }
    }, 1000);
}

// ------------------------------
// STOP FOCUS TIMER
// ------------------------------

export function stopFocusTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    remainingSeconds = 0;
    totalDurationSeconds = 0;
    isRunning = false;
    activeSessionId = null;
}

// ------------------------------
// GET REMAINING TIME
// ------------------------------

export function getRemainingTime() {
    return remainingSeconds;
}

// ------------------------------
// CHECK TIMER STATUS
// ------------------------------

export function isFocusTimerRunning() {
    return isRunning;
}



// ------------------------------
// BREAK TIMER
// ------------------------------

export async function startBreakTimer(
    minutes,
    onTick = null,
    onComplete = null,
    breakType = "short_break"
) {
    if (!Number.isFinite(minutes) || minutes <= 0) {
        throw new Error("Please enter a valid break duration.");
    }

    stopFocusTimer();

    totalDurationSeconds = minutes * 60;
    remainingSeconds = totalDurationSeconds;

    try {
        const session = await startFocusSession({
            subject: breakType === "long_break" ? "Long Break" : "Short Break",
            duration_seconds: totalDurationSeconds,
            dnd_enabled: false,
            session_type: breakType
        });

        activeSessionId = session.session_id;
        isRunning = true;

        if (onTick) {
            onTick(remainingSeconds);
        }

        timerInterval = setInterval(() => {
            remainingSeconds--;

            if (onTick) {
                onTick(remainingSeconds);
            }

            if (remainingSeconds <= 0) {
                finishFocusTimer(onComplete);
            }
        }, 1000);

    } catch (error) {
        console.error("Break session start error:", error);
        stopFocusTimer();
        throw error;
    }
}