import { generateStudyPlan } from "./api.js";

let currentStudyPlan = null;

export async function createStudyPlan(details) {
    try {
        currentStudyPlan = await generateStudyPlan({
    subject: details.subject,
    examDate: details.examDate,
    dailyStudyHours: details.dailyStudyHours,
    topics: details.topics,
    syllabusFileName: details.syllabusFileName || null
});
        return currentStudyPlan;
    } catch (error) {
        console.error("Study plan generation error:", error);
        throw error;
    }
}

export function getStudyPlan() {
    return currentStudyPlan;
}

export function clearStudyPlan() {
    currentStudyPlan = null;
}