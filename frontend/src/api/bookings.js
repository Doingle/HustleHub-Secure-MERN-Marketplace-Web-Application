import { request } from './client';

export const bookingsApi = {
  /**
   * Client only. Creates the booking and its (simulated) transaction record.
   * → 201 { booking } where booking.transaction is the receipt · 429 when booking too quickly
   */
  create({ gigId, packageId, startDate, phone, brief }) {
    return request('/bookings', {
      method: 'POST',
      body: { gigId, packageId, startDate, phone, brief },
    });
  },

  /** Client only: bookings they made → { bookings } */
  mine() {
    return request('/bookings/mine');
  },

  /** Freelancer only: bookings on their gigs + income → { bookings, summary } */
  received() {
    return request('/bookings/received');
  },
};