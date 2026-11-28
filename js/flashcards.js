import { generateFlashcards } from "./api.js";

let flashcards = [];

export async function createFlashcards(topic) {
    try {
        const response = await generateFlashcards(topic);

        flashcards = response.flashcards || response.cards || [];

        return flashcards;
    } catch (error) {
        console.error("Flashcard generation error:", error);
        throw error;
    }
}

export function getFlashcards() {
    return [...flashcards];
}

export function resetFlashcards() {
    flashcards = [];
}

export function flipFlashcard(index) {
    if (index < 0 || index >= flashcards.length) {
        return null;
    }

    const card = flashcards[index];

    return {
        ...card,
        flipped: !card.flipped
    };
}