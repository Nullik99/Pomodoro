let timer = {
    minute: 0,
    second: 0,
    isrunning: false,
    displayElement: null,
    timeoutId: null,
};
let bb = () => {
    let now = Date.now();
    if (timer.displayElement) {
        timer.displayElement.textContent =
            timer.minute + ':' + timer.second.toString().padStart(2, '0');
    }

    console.log(timer.minute + ':' + timer.second);
    if (timer.isrunning === false) {
        return;
    } else if (timer.minute === 0 && timer.second === 0) {
        timer.isrunning = false;
        if (timer.onEnd) {
            timer.onEnd();
        }
        console.log('The end');
        return;
    } else if (timer.second === 0) {
        timer.minute--;
        timer.second = 59;
    } else {
        timer.second--;
    }
    let expectTime = (Date.now() - now) % 1000;
    if (timer.timeoutId) {
        clearTimeout(timer.timeoutId);
    }
    timer.timeoutId = setTimeout(bb, 1000 - expectTime);
};

export { timer, bb };
