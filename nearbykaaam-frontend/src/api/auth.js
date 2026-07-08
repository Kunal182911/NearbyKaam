import apiClient from "./client";


export async function signupUser(payload) {
  const response = await apiClient.post("/auth/signup/", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await apiClient.post("/auth/login/", payload);
  return response.data;
}

export async function logoutUser() {
  const response = await apiClient.post("/auth/logout/");
  return response.data;
}

export async function getCurrentUser() {
  const response = await apiClient.get("/auth/me/");
  return response.data;
}

export async function updateCurrentUser(payload) {
  const response = await apiClient.put("/auth/me/", payload);
  return response.data;
}
