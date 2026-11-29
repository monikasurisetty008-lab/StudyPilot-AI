import {
    createExam,
    uploadSyllabusPdf,
    parseSyllabus as parseSyllabusAPI,
    saveParsedSyllabus,
    generateTimetable,
    getTimetable
} from "./api.js";

let currentStudyPlan = null;


// CREATE EXAM
export async function createStudyPlan(details) {
    try {
        const examResult = await createExam({
            subject: details.subject,
            exam_date: details.examDate,
            daily_hours: Number(details.dailyStudyHours)
        });

        currentStudyPlan = examResult.exam || examResult;

        return currentStudyPlan;

    } catch (error) {
        console.error("Study plan creation error:", error);
        throw error;
    }
}


// UPLOAD PDF AND PARSE SYLLABUS
export async function processSyllabus(file) {
    try {
        const uploadResult = await uploadSyllabusPdf(file);

        const parseResult = await parseSyllabusAPI(
            uploadResult.extracted_text
        );

        return parseResult;

    } catch (error) {
        console.error("Syllabus processing error:", error);
        throw error;
    }
}


// PARSE MANUAL TOPICS
export async function parseSyllabus(text) {
    try {
        return await parseSyllabusAPI(text);

    } catch (error) {
        console.error("Topic parsing error:", error);
        throw error;
    }
}


// SAVE SYLLABUS TOPICS
export async function saveTopics(examId, units) {
    try {
        return await saveParsedSyllabus(examId, units);

    } catch (error) {
        console.error("Topic saving error:", error);
        throw error;
    }
}


// GENERATE TIMETABLE
export async function generatePlan(examId) {
    try {
        await generateTimetable(examId);

        const timetable = await getTimetable(examId);

        currentStudyPlan = timetable;

        return timetable;

    } catch (error) {
        console.error("Timetable generation error:", error);
        throw error;
    }
}


// GET CURRENT STUDY PLAN
export function getStudyPlan() {
    return currentStudyPlan;
}


// CLEAR STUDY PLAN
export function clearStudyPlan() {
    currentStudyPlan = null;
}