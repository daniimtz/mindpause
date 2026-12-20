
const editor = document.getElementById("notes-editor");

const counter = document.getElementById("word-count");

const status = document.getElementById("save-status");

const STORAGE_KEY = "mindpause.note";


function updateCounter() {

    const text = editor.value.trim();

    const words = text
        ? text.split(/\s+/).length
        : 0;

    counter.textContent = words + " palabras";

}


try {

    editor.value =
        localStorage.getItem(STORAGE_KEY) || "";

} catch (error) {

    status.textContent =
        "El almacenamiento local no está disponible.";

}


editor.addEventListener("input", () => {

    updateCounter();

    status.textContent = "Cambios sin guardar";

});


document.getElementById("save-note")
    .addEventListener("click", () => {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                editor.value
            );

            status.textContent = "Nota guardada";

        } catch (error) {

            status.textContent =
                "No se ha podido guardar la nota.";

        }

    });


document.getElementById("delete-note")
    .addEventListener("click", () => {

        const confirmed = confirm(
            "¿Quieres borrar esta nota?"
        );

        if (!confirmed) return;

        try {

            localStorage.removeItem(STORAGE_KEY);

            editor.value = "";

            updateCounter();

            status.textContent = "Nota eliminada";

        } catch (error) {

            status.textContent =
                "No se ha podido borrar la nota.";

        }

    });


document.getElementById("export-note")
    .addEventListener("click", () => {

        const blob = new Blob(
            [editor.value],
            { type: "text/plain;charset=utf-8" }
        );

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;

        link.download = "mindpause-nota.txt";

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 1000);

    });


updateCounter();
