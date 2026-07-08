import apiClient from "./client";


export async function getBookings(params = {}) {
  const { data } = await apiClient.get("/bookings/", { params });
  return data;
}

export async function getProviderBookings(params = {}) {
  const { data } = await apiClient.get("/bookings/", { params });
  return data;
}

export async function createBooking(payload) {
  const { data } = await apiClient.post("/bookings/", payload);
  return data;
}

export async function getBooking(bookingId) {
  const { data } = await apiClient.get(`/bookings/${bookingId}/`);
  return data;
}

export async function updateBookingStatus(bookingId, status) {
  const { data } = await apiClient.patch(`/bookings/${bookingId}/status/`, { status });
  return data;
}

export async function updateBookingQuote(bookingId, quotedPrice) {
  const { data } = await apiClient.patch(`/bookings/${bookingId}/quote/`, { quoted_price: quotedPrice });
  return data;
}
