//-----------------------------------------------------------
//navigation.js
//-----------------------------------------------------------

import { CalendarCheck, Compass, LayoutGrid, Plus, Receipt, Users, Wallet } from 'lucide-react';

/**=========================================================================**/
// Main navigation per role, as drawn in the designs.
export const NAV =
{
  client: [
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/bookings', label: 'My bookings', icon: CalendarCheck },
  ],
  freelancer: [
    { to: '/freelancer/gigs', label: 'My gigs', icon: LayoutGrid, end: true },
    { to: '/freelancer/income', label: 'Bookings & income', shortLabel: 'Income', icon: Wallet },
  ],
  admin: [
    { to: '/admin/users', label: 'Users', icon: Users },
    { to: '/admin/gigs', label: 'Gigs', icon: LayoutGrid },
    { to: '/admin/transactions', label: 'Transactions', icon: Receipt },
  ],
};

export const CREATE_GIG = { to: '/freelancer/gigs/new', label: 'Create gig', icon: Plus };

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
