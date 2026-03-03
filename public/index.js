import { bb, timer } from './timer.mjs';
const controlBtn = document.getElementById('controlBtn');
const resetBtn = document.getElementById('resetBtn');
const b = document.getElementById('timers');

//регистрация
document
    .getElementById('registerBtn')
    .addEventListener('click', async function () {
        const username = document.getElementById('username').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const data = {
            username: username,
            email: email,
            password: password,
        };
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
        });
    });
//Логика входа
document.getElementById('auth').addEventListener('click', async function () {
    const username = document.getElementById('authusername').value;
    const password = document.getElementById('authpassword').value;
    const data = {
        username: username,
        password: password,
    };
    const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    });
    if (response.ok) {
        window.location.reload();
    } else {
        const result = await response.json();
        alert(result.message || 'Ошибка авторизации');
    }
});
//ЛОгика таймера
let timerState = 'stopped';

const minutesInput = document.getElementById('minutes');
const start = () => {
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    timer.isrunning = true;
    timerState = 'running';
    timer.minute = minutesInput.value;
    timer.displayElement = b;
    controlBtn.textContent = 'Пауза';

    bb();
};
const pause = () => {
    timer.isrunning = false;
    controlBtn.textContent = 'Продолжить';
    timerState = 'paused';
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
};
const resume = () => {
    timer.isrunning = true;
    timerState = 'running';
    controlBtn.textContent = 'Пауза';
    bb();
};
controlBtn.addEventListener('click', () => {
    if (timerState === 'stopped') {
        start();
    } else if (timerState === 'running') {
        pause();
    } else if (timerState === 'paused') {
        resume();
    }
});
resetBtn.addEventListener('click', () => {
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    timerState = 'stopped';
    timer.isrunning = false;
    timer.minute = minutesInput.value;

    timer.second = 0;
    if (timer.displayElement) {
        timer.displayElement.textContent =
            timer.minute + ':' + timer.second.toString().padStart(2, '0');
    }
    controlBtn.textContent = 'Старт';
});
timer.onEnd = () => {
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    controlBtn.textContent = 'Старт';
    timerState = 'stopped';
};
