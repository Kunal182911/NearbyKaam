import apiClient from "./client";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8000/api";

export async function createWebSocketTicket() {
  const { data } = await apiClient.post("/auth/ws-ticket/");
  return data.ticket;
}

export function buildWebSocketUrl(path, params = {}) {
  const apiUrl = new URL(API_BASE_URL, window.location.origin);
  const protocol = apiUrl.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = new URL(`${protocol}//${apiUrl.host}${path.startsWith("/") ? path : `/${path}`}`);

  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      wsUrl.searchParams.set(key, value);
    }
  });

  return wsUrl.toString();
}
