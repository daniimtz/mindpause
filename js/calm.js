
const circle =
    document.getElementById("breathing-circle");

const text =
    document.getElementById("breathing-text");

const button =
    document.getElementById("breathing-button");

let running = false;
let timer = null;


function inhale() {

    if (!running) return;

    circle.className = "breathing-circle inhale";

    text.textContent = "Inhala suavemente";

    timer = setTimeout(exhale, 4000);

}


function exhale() {

    if (!running) return;

    circle.className = "breathing-circle exhale";

    text.textContent = "Exhala suavemente";

    timer = setTimeout(inhale, 6000);

}


function stop() {

    running = false;

    clearTimeout(timer);

    circle.className = "breathing-circle";

    text.textContent = "Respira a tu ritmo";

    button.textContent = "Comenzar";

}


button.addEventListener("click", () => {

    if (running) {

        stop();

    } else {

        running = true;

        button.textContent = "Detener";

        inhale();

    }

});


document.addEventListener("visibilitychange", () => {

    if (document.hidden && running) {

        stop();

    }

});
