import { SoundEffects } from './sound.js';

/**
 * Pomodoro Timer System
 * Handles play, pause, transition between Focus and Break modes,
 * SVG stroke animation, and desktop notifications.
 */
export class PomodoroTimer {
    constructor(displayElement, ringElement, playButton, modeButton) {
        this.displayElement = displayElement;
        this.ringElement = ringElement;
        this.playButton = playButton;
        this.modeButton = modeButton;

        this.focusDuration = 25 * 60; // 25 minutes
        this.breakDuration = 5 * 60;  // 5 minutes
        this.currentTime = this.focusDuration;
        this.timerState = 'idle';     // 'idle', 'focusing', 'paused', 'breaking'
        this.intervalId = null;

        // Initialize SVG circle dashboard
        if (this.ringElement) {
            const radius = this.ringElement.r.baseVal.value;
            this.circumference = 2 * Math.PI * radius;
            this.ringElement.style.strokeDasharray = `${this.circumference} ${this.circumference}`;
            this.ringElement.style.strokeDashoffset = this.circumference;
        }

        this.init();
    }

    init() {
        if (!this.playButton || !this.modeButton) return;
        this.playButton.addEventListener('click', () => this.toggle());
        this.modeButton.addEventListener('click', () => this.toggleMode());
        this.updateDisplay();
        this.updateButtons();
    }

    toggle() {
        if (this.timerState === 'idle' || this.timerState === 'paused') {
            this.start('focusing');
        } else if (this.timerState === 'breaking') {
            this.start('breaking');
        } else if (this.timerState === 'focusing') {
            this.pause();
        }
        SoundEffects.playClick();
    }

    start(state) {
        this.timerState = state;
        this.updateButtons();
        
        if (this.intervalId) clearInterval(this.intervalId);
        this.intervalId = setInterval(() => {
            this.currentTime--;
            this.updateDisplay();
            
            if (this.currentTime <= 0) {
                this.completeCycle();
            }
        }, 1000);
    }

    pause() {
        this.timerState = 'paused';
        clearInterval(this.intervalId);
        this.intervalId = null;
        this.updateButtons();
    }

    toggleMode() {
        clearInterval(this.intervalId);
        this.intervalId = null;
        
        if (this.timerState === 'breaking') {
            this.timerState = 'idle';
            this.currentTime = this.focusDuration;
        } else {
            this.timerState = 'breaking';
            this.currentTime = this.breakDuration;
        }
        
        this.updateDisplay();
        this.updateButtons();
        SoundEffects.playClick();
    }

    completeCycle() {
        clearInterval(this.intervalId);
        this.intervalId = null;
        SoundEffects.playTimerAlert();

        if (this.timerState === 'focusing') {
            this.timerState = 'breaking';
            this.currentTime = this.breakDuration;
            this.showNotification("Session Finished!", "Great job! Time for a 5-minute break.");
        } else {
            this.timerState = 'idle';
            this.currentTime = this.focusDuration;
            this.showNotification("Break Ended!", "Ready to dive back in? Let's focus.");
        }

        this.updateDisplay();
        this.updateButtons();
    }

    updateDisplay() {
        const mins = Math.floor(this.currentTime / 60);
        const secs = this.currentTime % 60;
        const formattedTime = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        
        if (this.displayElement) {
            this.displayElement.textContent = formattedTime;
        }

        // Circular progress calculation
        if (this.ringElement) {
            const maxDuration = (this.timerState === 'breaking') ? this.breakDuration : this.focusDuration;
            const progress = (maxDuration - this.currentTime) / maxDuration;
            const offset = this.circumference - (progress * this.circumference);
            this.ringElement.style.strokeDashoffset = offset;
        }
    }

    updateButtons() {
        if (!this.playButton || !this.modeButton) return;
        
        if (this.timerState === 'focusing') {
            this.playButton.innerHTML = `
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1"></rect>
                    <rect x="14" y="5" width="4" height="14" rx="1"></rect>
                </svg>
            `;
            this.modeButton.textContent = 'Focusing...';
            this.modeButton.className = 'timer-mode-badge focus';
        } else if (this.timerState === 'breaking') {
            this.playButton.innerHTML = `
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <rect x="6" y="5" width="4" height="14" rx="1"></rect>
                    <rect x="14" y="5" width="4" height="14" rx="1"></rect>
                </svg>
            `;
            this.modeButton.textContent = 'Break Time';
            this.modeButton.className = 'timer-mode-badge break';
        } else {
            this.playButton.innerHTML = `
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M8 5v14l11-7z"></path>
                </svg>
            `;
            this.modeButton.textContent = 'Start Focus';
            this.modeButton.className = 'timer-mode-badge idle';
        }
    }

    showNotification(title, message) {
        if (Notification.permission === 'granted') {
            new Notification(title, { body: message });
        } else if (Notification.permission !== 'denied') {
            Notification.requestPermission().then(permission => {
                if (permission === 'granted') {
                    new Notification(title, { body: message });
                }
            });
        }
    }
}
