import { generateExamQuestions } from "./api.js";

let examQuestions = [];
let examResults = null;

export async function startExam(topic, count = 10) {
    try {
        const response = await generateExamQuestions(topic, count);

        examQuestions = response.questions || [];
        examResults = null;

        return examQuestions;
    } catch (error) {
        console.error("Exam generation error:", error);
        throw error;
    }
}

export function getExamQuestions() {
    return [...examQuestions];
}

export function submitExam(answers) {
    let score = 0;

    examQuestions.forEach((question, index) => {
        if (answers[index] === question.answer) {
            score++;
        }
    });

    examResults = {
        score,
        total: examQuestions.length,
        percentage: examQuestions.length
            ? (score / examQuestions.length) * 100
            : 0
    };

    return examResults;
}

export function getExamResults() {
    return examResults;
}

export function resetExam() {
    examQuestions = [];
    examResults = null;
}