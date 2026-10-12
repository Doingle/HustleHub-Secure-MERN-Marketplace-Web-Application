//-----------------------------------------------------------
//LegalPage.jsx
//-----------------------------------------------------------

import { Logo } from '../components/ui/Logo';

/**=========================================================================**/
// The text of the Terms of use and Privacy policy pages.
const CONTENT =
{
  terms:
  {
    title: 'Terms of use',
    sections: [
      ['Using HustleHub+', 'HustleHub+ is a student project for INSY7314. Freelancers list services and clients book them. Payments are simulated — no money changes hands.'],
      ['Your account', 'Keep your password private. You are responsible for activity on your account. Admins can suspend accounts that break these terms.'],
      ['Gigs and bookings', 'Gigs must describe real, lawful services. Misleading listings, academic dishonesty and spam are removed.'],
    ],
  },
  privacy:
  {
    title: 'Privacy policy',
    sections: [
      ['What we store', 'Your name, email, a hashed password (never the password itself), your gigs, bookings and their transaction records.'],
      ['Who can see it', 'Clients and freelancers see each other’s display name (e.g. “Lerato M.”). Admins see masked email addresses only.'],
      ['Sessions', 'You are logged out automatically after a period of inactivity, and when you close the tab.'],
    ],
  },
};



// ----------------------------------------------------------------//
// Shows the Terms of use or the Privacy policy, depending on `kind`.
export default function LegalPage({ kind })
{
  const page = CONTENT[kind];

  return (
    <div className="legal">
      <Logo to="/" />
      <h1 className="page-title legal__title">{page.title}</h1>
      {page.sections.map(([heading, text]) => (
        <section key={heading} className="legal__section">
          <h2 className="section-title">{heading}</h2>
          <p className="body-text">{text}</p>
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
