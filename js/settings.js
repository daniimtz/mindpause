
let settings = getSettings();

const themeButtons =
    document.querySelectorAll("[data-theme]");

const fontSize =
    document.getElementById("font-size");

const reduceMotion =
    document.getElementById("reduce-motion");

const status =
    document.getElementById("settings-status");


function updateInterface() {

    themeButtons.forEach(button => {

        const active =
            button.dataset.theme === settings.theme;

        button.classList.toggle("active", active);

        button.setAttribute(
            "aria-pressed",
            String(active)
        );

    });

    fontSize.value = settings.fontSize;

    reduceMotion.checked = settings.reduceMotion;

}


function persistSettings() {

    const saved = saveSettings(settings);

    status.textContent = saved
        ? "Ajustes guardados"
        : "Ajustes aplicados, pero no guardados";

    updateInterface();

}


themeButtons.forEach(button => {

    button.addEventListener("click", () => {

        settings.theme = button.dataset.theme;

        persistSettings();

    });

});


fontSize.addEventListener("change", () => {

    settings.fontSize = fontSize.value;

    persistSettings();

});


reduceMotion.addEventListener("change", () => {

    settings.reduceMotion = reduceMotion.checked;

    persistSettings();

});


document.getElementById("reset-settings")
    .addEventListener("click", () => {

        settings = { ...DEFAULT_SETTINGS };

        persistSettings();

    });


updateInterface();
