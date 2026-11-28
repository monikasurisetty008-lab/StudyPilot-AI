let timerInterval = null;
let remainingSeconds = 0;
let isRunning = false;

export function startFocusTimer(minutes, onTick = null, onComplete = null) {
    stopFocusTimer();

    remainingSeconds = minutes * 60;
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
            stopFocusTimer();

            if (onComplete) {
                onComplete();
            }
        }
    }, 1000);
}

export function pauseFocusTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
        isRunning = false;
    }
}

export function resumeFocusTimer(onTick = null, onComplete = null) {
    if (isRunning || remainingSeconds <= 0) {
        return;
    }

    isRunning = true;

    timerInterval = setInterval(() => {
        remainingSeconds--;

        if (onTick) {
            onTick(remainingSeconds);
        }

        if (remainingSeconds <= 0) {
            stopFocusTimer();

            if (onComplete) {
                onComplete();
            }
        }
    }, 1000);
}

export function stopFocusTimer() {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
    }

    remainingSeconds = 0;
    isRunning = false;
}

export function getRemainingTime() {
    return remainingSeconds;
}

export function isFocusTimerRunning() {
    return isRunning;
}