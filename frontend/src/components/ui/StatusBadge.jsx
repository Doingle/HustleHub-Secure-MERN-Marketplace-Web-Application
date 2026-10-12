//-----------------------------------------------------------
//StatusBadge.jsx
//-----------------------------------------------------------

/**=========================================================================**/
// Badges always carry a text label, so colour is never the only signal.
// Completed (done, good outcome) is green; Confirmed (scheduled) is blue.
const STATUS =
{
  pending: ['pending', 'Pending'],
  confirmed: ['confirmed', 'Confirmed'],
  completed: ['completed', 'Completed'],
  cancelled: ['cancelled', 'Cancelled'],
  suspended: ['suspended', 'Suspended'],
  active: ['completed', 'Active'],
  live: ['completed', 'Live'],
  draft: ['cancelled', 'Draft'],
  removed: ['suspended', 'Removed'],
  paid_simulated: ['completed', 'Paid (simulated)'],
};



// ----------------------------------------------------------------//
// Coloured label for the status of a booking, gig, account or payment.
export function StatusBadge({ status, size, className = '' })
{
  const [tone, label] = STATUS[status] || ['cancelled', status];
  return <span className={`badge badge--${tone} ${size === 'sm' ? 'badge--sm' : ''} ${className}`}>{label}</span>;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
