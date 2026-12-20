
import { normalizeText } from "./normalize.js";

export function tokenize(text) {

    const normalized = normalizeText(text);

    if (!normalized) {
        return [];
    }

    const words = normalized.split(" ");

    const tokens = [...words];

    // Generar bigramas

    for (let i = 0; i < words.length - 1; i++) {

        tokens.push(
            words[i] + "_" + words[i + 1]
        );

    }

    return tokens;

}
