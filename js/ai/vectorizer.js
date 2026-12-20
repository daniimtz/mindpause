
import { tokenize } from "./tokenizer.js";

export class Vectorizer {

    constructor() {

        this.vocabulary = new Map();
        this.idf = new Map();

    }

    fit(documents) {

        this.vocabulary.clear();
        this.idf.clear();

        const documentFrequency = new Map();

        documents.forEach(document => {

            const tokens = new Set(
                tokenize(document)
            );

            tokens.forEach(token => {

                if (!this.vocabulary.has(token)) {

                    this.vocabulary.set(
                        token,
                        this.vocabulary.size
                    );

                }

                documentFrequency.set(
                    token,
                    (documentFrequency.get(token) || 0) + 1
                );

            });

        });

        const total = documents.length;

        this.vocabulary.forEach((index, token) => {

            const frequency =
                documentFrequency.get(token);

            const idf = Math.log(
                (total + 1) / (frequency + 1)
            ) + 1;

            this.idf.set(token, idf);

        });

    }

    transform(text) {

        const tokens = tokenize(text);

        const vector = new Array(
            this.vocabulary.size
        ).fill(0);

        const frequencies = new Map();

        tokens.forEach(token => {

            frequencies.set(
                token,
                (frequencies.get(token) || 0) + 1
            );

        });

        frequencies.forEach((frequency, token) => {

            if (this.vocabulary.has(token)) {

                const index =
                    this.vocabulary.get(token);

                const tf =
                    frequency / tokens.length;

                vector[index] =
                    tf * this.idf.get(token);

            }

        });

        return vector;

    }

}
