import { getDashboardStats } from "./api.js";

let dashboardData = null;

export async function loadDashboard() {
    try {
        dashboardData = await getDashboardStats();
        return dashboardData;
    } catch (error) {
        console.error("Dashboard loading error:", error);
        return null;
    }
}

export function getDashboardData() {
    return dashboardData;
}

export function updateDashboardData(data) {
    dashboardData = data;
}