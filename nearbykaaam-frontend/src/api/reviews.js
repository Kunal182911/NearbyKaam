import apiClient from "./client";


export async function createBookingReview(bookingId, payload) {
  const { data } = await apiClient.post(`/bookings/${bookingId}/review/`, payload);
  return data;
}

export async function getProviderReviews(providerId, params = {}) {
  const { data } = await apiClient.get(`/providers/${providerId}/reviews/`, { params });
  return data;
}
