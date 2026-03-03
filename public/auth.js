import { bb, timer } from './timer.mjs';
const controlBtn = document.getElementById('controlBtn');
const resetBtn = document.getElementById('resetBtn');
document.getElementById('sendData').addEventListener('click', () => {
    totalTime();
    apiData();
});

resetBtn.disabled = true;
const b = document.getElementById('timers');
document.getElementById('exit').addEventListener('click', async () => {
    await apiData();
    await exitButton();
    window.location.reload();
}); // Кнопка выхода
async function exitButton() {
    await fetch('/api/clear-cookies', {
        method: 'POST',
        credentials: 'include', // Важно для отправки cookies
    })
        .then((response) => {
            if (response.ok) {
                alert('HttpOnly cookies удалены через сервер');
                // Перенаправляем пользователя или обновляем страницу
                // window.location.href = '/';
            }
        })
        .catch((error) => console.error('Ошибка:', error));
}
//////

//////
let lastPauseSecond = 0;
let lastPauseminute = 0;
////api для сохранения

const apiData = async () => {
    const data = {
        date: `${NumberOfCurrentYear}-${String(NumberOfCurrentMonth + 1).padStart(2, '0')}-${String(NumberOfDay).padStart(2, '0')}`,
        minute: totalMinutes,
        second: totalSeconds,
    };
    await fetch('/api/auth/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
    }).then((response) => {
        if (response.ok) {
            alert('Данные отправленны успешно');
            localStorage.clear();
            window.location.href = '/';
        }
    });
};

//ЛОгика таймера
let timerState = 'stopped';

const minutesInput = document.getElementById('minutes');
const start = () => {
    resetBtn.disabled = false;
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    timer.isrunning = true;
    timerState = 'running';
    timer.minute = minutesInput.value;
    timer.displayElement = b;
    controlBtn.textContent = 'Пауза';
    lastPauseSecond = 59;
    lastPauseminute = minutesInput.value;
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
    /////
    lastPauseSecond = timer.second;
    lastPauseminute = timer.minute + 1;
    bb();
};

controlBtn.addEventListener('click', () => {
    if (timerState === 'stopped') {
        start();
    } else if (timerState === 'running') {
        const timeSpent = lastPauseSecond - timer.second;
        const timeSpentMinite = lastPauseminute - timer.minute;
        pause();

        addTime(timeSpentMinite, timeSpent);
        totalTime();
        document.getElementById('selectedAllTime').innerHTML =
            `${totalMinutes} минут ${totalSeconds} секунд`;
    } else if (timerState === 'paused') {
        resume();
    }
});
resetBtn.addEventListener('click', () => {
    resetBtn.disabled = true;
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    const timeSpent = lastPauseSecond - timer.second;
    const timeSpentMinite = lastPauseminute - timer.minute;

    if (timerState === 'running') {
        addTime(timeSpentMinite, timeSpent);
        totalTime();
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
    document.getElementById('selectedAllTime').innerHTML =
        `${totalMinutes} минут ${totalSeconds} секунд`;
});
timer.onEnd = () => {
    resetBtn.disabled = true;
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
        timer.timeoutId = null;
    }
    controlBtn.textContent = 'Старт';
    timerState = 'stopped';
    timer.isrunning = false;
};
// ЛОГИКА кастомного календаря

const days = document.getElementById('calendarDays');
const currentMonth = document.getElementById('currentMonth');
const AllMonth = [
    'Январь',
    'Февраль',
    'Март',
    'Апрель',
    'Май',
    'Июнь',
    'Июль',
    'Август',
    'Сентябрь',
    'Октябрь',
    'Ноябрь',
    'Декабрь',
];
//Номер текщуго года
let NumberOfCurrentYear = new Date().getFullYear();
//Номер текщуго месяуца
let NumberOfCurrentMonth = new Date().getMonth();
//Номер текщуго дня
let NumberOfDay = new Date().getDate();
//День недели 1 числа месяца
function getFirstDayOfMonth(year, month) {
    let day = new Date(year, month, 1).getDay();
    return day === 0 ? 6 : day - 1;
}
// Функция для получения количества дней в месяце
function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}
// Функция для проверки, является ли дата сегодняшним днем
function isToday(year, month, day) {
    const today = new Date();
    return (
        year === today.getFullYear() &&
        month === today.getMonth() &&
        day === today.getDate()
    );
}
function renderDays() {
    days.innerHTML = ``;
    const firstDay = getFirstDayOfMonth(
        NumberOfCurrentYear,
        NumberOfCurrentMonth,
    );
    const daysInMonth = getDaysInMonth(
        NumberOfCurrentYear,
        NumberOfCurrentMonth,
    );
    // Пустые ячейки для дней предыдущего месяца
    for (let v = 0; v < firstDay; v++) {
        days.innerHTML += `<div class="emptyww"></div>`;
    }
    // Дни текущего месяца
    for (let i = 1; i <= daysInMonth; i++) {
        let d = '';
        if (isToday(NumberOfCurrentYear, NumberOfCurrentMonth, i)) {
            d = ' today';
        }

        days.innerHTML += `<div class="day${d}">${i}</div>`;
    }

    // Обновляем отображение месяца
    currentMonth.innerHTML = `<p1>${AllMonth[NumberOfCurrentMonth]} ${NumberOfCurrentYear}</p1>`;
}
renderDays();

function nextMonth() {
    NumberOfCurrentMonth++;
    if (NumberOfCurrentMonth > 11) {
        NumberOfCurrentMonth = 0;
        NumberOfCurrentYear++;
    }
    renderDays();
}

function prevMonth() {
    NumberOfCurrentMonth--;
    if (NumberOfCurrentMonth < 0) {
        NumberOfCurrentMonth = 11;
        NumberOfCurrentYear--;
    }
    renderDays();
}
let selectedDate = null;
let dayNumber;

document.getElementById('prevMonth').addEventListener('click', prevMonth);
document.getElementById('nextMonth').addEventListener('click', nextMonth);
days.addEventListener('click', function (event) {
    if (event.target.classList.contains('day')) {
        dayNumber = parseInt(event.target.textContent);
    }
    document.querySelectorAll('.day.selected').forEach((day) => {
        day.classList.remove('selected');
    });
    event.target.classList.add('selected');
    selectedDate = {
        year: NumberOfCurrentYear,
        month: NumberOfCurrentMonth,
        day: dayNumber,
    };
    let timeData = `${NumberOfCurrentYear}-${String(NumberOfCurrentMonth + 1).padStart(2, '0')}-${String(dayNumber).padStart(2, '0')} `;
    GetTimeData(timeData);
});
// Загрузка в локалсторейдж

function addTime(timeSpentMinite, timeSpent) {
    const data = {
        id: Date.now(),
        date: `${NumberOfCurrentYear}-${String(NumberOfCurrentMonth + 1).padStart(2, '0')}-${String(NumberOfDay).padStart(2, '0')}`,
        minute: timeSpentMinite - 1,
        second: timeSpent,
    };
    let timeRecords = JSON.parse(localStorage.getItem('timeRecords')) || [];
    timeRecords.push(data);
    localStorage.setItem('timeRecords', JSON.stringify(timeRecords));
    return data;
}
// выгрузка из локалсторейджа
let totalMinutes = 0;
let totalSeconds = 0;
function totalTime() {
    const savedData = localStorage.getItem('timeRecords');
    if (!savedData) {
        console.log('Нет данных в localStorage');
    }
    try {
        const data = JSON.parse(savedData);
        totalMinutes = 0;
        totalSeconds = 0;

        data.forEach((item) => {
            totalMinutes += item.minute || 0;
            totalSeconds += item.second || 0;
        });
        totalMinutes += Math.floor(totalSeconds / 60);
        totalSeconds = totalSeconds % 60;

        console.log(`Итого: ${totalMinutes} минут ${totalSeconds} секунд`);
        return { totalMinutes, totalSeconds };
    } catch (error) {
        console.error('Ошибка при парсинге данных:', error);
        return { totalMinutes: 0, totalSeconds: 0 };
    }
}
totalTime();
document.getElementById('selectedAllTime').innerHTML =
    `${totalMinutes} минут ${totalSeconds} секунд`;
//////////Получаем данные
async function GetTimeData(timeData) {
    const response = await fetch('/api/auth/getdata', {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
        body: timeData,
    });
    const result = await response.json();
    document.getElementById('selectedDate').innerHTML =
        `${timeData} Потратил ${result.data} Минут`;
}
