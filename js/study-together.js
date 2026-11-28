import { createStudyRoom, joinStudyRoom } from "./api.js";

let currentRoom = null;

export async function createRoom(roomName) {
    try {
        currentRoom = await createStudyRoom(roomName);

        return currentRoom;
    } catch (error) {
        console.error("Room creation error:", error);
        throw error;
    }
}

export async function joinRoom(roomCode) {
    try {
        currentRoom = await joinStudyRoom(roomCode);

        return currentRoom;
    } catch (error) {
        console.error("Room joining error:", error);
        throw error;
    }
}

export function getCurrentRoom() {
    return currentRoom;
}

export function leaveRoom() {
    currentRoom = null;
}