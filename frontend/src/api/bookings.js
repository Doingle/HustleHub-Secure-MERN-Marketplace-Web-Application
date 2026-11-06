//-----------------------------------------------------------
//bookings.js
//-----------------------------------------------------------

import { request } from './client';
import { bookingFromApi, convertField, incomeSummaryFromApi, taxFromApi } from './money';

/**=========================================================================**/
// Amounts come back from the server in cents and reach components in rand (see ./money).
export const bookingsApi =
{
  // Client only. Creates the booking and its (simulated) transaction record.
  // → 201 { booking } where booking.transaction is the receipt · 429 when booking too quickly
  create({ gigId, packageId, startDate, phone, brief })
  {
    return request('/bookings',
    {
      method: 'POST',
      body: { gigId, packageId, startDate, phone, brief },
    }).then((data) => convertField(data, 'booking', bookingFromApi));
  },

  // Client only: bookings they made → { bookings }
  mine()
  {
    return request('/bookings/mine').then((data) => convertField(data, 'bookings', bookingFromApi));
  },

  // Freelancer only: bookings on their gigs + income → { bookings, summary }
  received()
  {
    return request('/bookings/received').then((data) =>
      convertField(convertField(data, 'bookings', bookingFromApi), 'summary', incomeSummaryFromApi),
    );
  },

  // Freelancer only: income so far this tax year, a projection of the whole year, and the estimated tax with a monthly
  // amount to set aside, plus the twelve months for the chart. Amounts arrive in rand; see taxFromApi for the fields.
  // → 200 { taxYearLabel, earnedToDate, projectedAnnualIncome, estimatedAnnualTax, monthly, … } · 403 for a client
  incomeTax()
  {
    return request('/bookings/income/tax').then(taxFromApi);
  },
};

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
