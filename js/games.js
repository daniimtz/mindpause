
const grid = document.getElementById("games-grid");

const search = document.getElementById("game-search");

const filters = document.querySelectorAll(".filter");

const emptyMessage =
    document.getElementById("empty-message");

let games = [];
let currentCategory = "all";


function normalize(text) {

    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/\p{M}/gu, "")
        .trim();

}


async function loadGames() {

    try {

        const response = await fetch(
            "../data/games.json"
        );

        if (!response.ok) {
            throw new Error("Error de carga");
        }

        games = await response.json();

        renderGames();

    } catch (error) {

        emptyMessage.hidden = false;

        emptyMessage.textContent =
            "No se ha podido cargar el catálogo.";

        console.error(error);

    }

}


function renderGames() {

    grid.replaceChildren();

    const query = normalize(search.value);

    const filteredGames = games.filter(game => {

        const matchesSearch = normalize(
            game.name + " " + game.description
        ).includes(query);

        const matchesCategory =
            currentCategory === "all" ||
            game.category === currentCategory;

        return matchesSearch && matchesCategory;

    });

    emptyMessage.hidden = filteredGames.length > 0;

    emptyMessage.textContent =
        "No se han encontrado juegos.";

    filteredGames.forEach(game => {

        const card = document.createElement(
            game.available ? "a" : "article"
        );

        card.className = "game-card";

        if (game.available) {

            card.href = game.path;

            card.classList.add("available");

        }

        const icon = document.createElement("div");

        icon.className = "game-preview-icon";

        icon.textContent = game.icon;

        icon.setAttribute("aria-hidden", "true");

        const title = document.createElement("h2");

        title.textContent = game.name;

        const description = document.createElement("p");

        description.textContent = game.description;

        const status = document.createElement("span");

        status.className = "game-status";

        status.textContent = game.available
            ? "Jugar →"
            : "En desarrollo";

        card.append(
            icon,
            title,
            description,
            status
        );

        grid.appendChild(card);

    });

}


search.addEventListener("input", renderGames);


filters.forEach(button => {

    button.addEventListener("click", () => {

        filters.forEach(filter => {

            filter.classList.remove("active");

        });

        button.classList.add("active");

        currentCategory = button.dataset.category;

        renderGames();

    });

});


loadGames();
