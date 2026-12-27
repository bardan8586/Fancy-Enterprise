const rawBaseUrl = import.meta.env.VITE_BACKEND_URL || "http://localhost:3000";

export const API_BASE_URL = String(rawBaseUrl).replace(/\/$/, "");
