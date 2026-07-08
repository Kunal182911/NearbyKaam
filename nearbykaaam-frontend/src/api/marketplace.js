import apiClient from "./client";


export async function getCategories() {
  const response = await apiClient.get("/categories/");
  return response.data;
}

export async function getProviders(params = {}) {
  const response = await apiClient.get("/providers/", { params });
  return response.data;
}

export async function getProvider(providerId) {
  const response = await apiClient.get(`/providers/${providerId}/`);
  return response.data;
}

export async function getProviderReviews(providerId, params = {}) {
  const response = await apiClient.get(`/providers/${providerId}/reviews/`, { params });
  return response.data;
}

export async function getMyProviderProfile() {
  const response = await apiClient.get("/providers/me/");
  return response.data;
}

export async function updateMyProviderProfile(formData) {
  const response = await apiClient.put("/providers/me/", formData);
  return response.data;
}
