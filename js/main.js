
const SETTINGS_KEY = "mindpause.settings";

const DEFAULT_SETTINGS = {
    theme: "forest",
    fontSize: "normal",
    reduceMotion: false
};


function getSettings() {

    try {

        const saved = JSON.parse(
            localStorage.getItem(SETTINGS_KEY)
        );

        return {
            ...DEFAULT_SETTINGS,
            ...saved
        };

    } catch (error) {

        return { ...DEFAULT_SETTINGS };

    }

}


function applySettings(settings) {

    const root = document.documentElement;

    root.dataset.theme = settings.theme;

    root.dataset.fontSize = settings.fontSize;

    root.classList.toggle(
        "reduce-motion",
        settings.reduceMotion === true
    );

}


function saveSettings(settings) {

    applySettings(settings);

    try {

        localStorage.setItem(
            SETTINGS_KEY,
            JSON.stringify(settings)
        );

        return true;

    } catch (error) {

        return false;

    }

}


applySettings(getSettings());
