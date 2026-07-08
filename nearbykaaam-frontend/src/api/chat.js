import apiClient from "./client";


export async function getBookingMessages(bookingId) {
  const { data } = await apiClient.get(`/bookings/${bookingId}/messages/`);
  return data;
}
