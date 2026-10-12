//-----------------------------------------------------------
//AuthShowcase.jsx
//-----------------------------------------------------------

import { formatFromPrice, formatMoney } from '../../utils/format';
import { getCategory } from '../../constants/categories';
import { Avatar } from '../ui/Avatar';
import { CoverImage } from '../ui/CoverImage';
import { StatusBadge } from '../ui/StatusBadge';

// Decorative artwork for the left side of the auth pages (hidden from screen readers).
// Covers use the pastel + line-icon style from the design rather than photos.

/**=========================================================================**/
// Sample gig cards for the client artwork, one list per column.
const COLUMNS = [
  [
    { title: 'Logo & brand identity for small businesses', who: 'Lerato M.', tone: 0, cat: 'design', h: 190 },
    { title: 'Podcast editing and mixing per episode', who: 'Pieter S.', tone: 1, cat: 'music-audio', price: 600, h: 200 },
    { title: 'CV and LinkedIn profile rewrite', who: 'Amara N.', tone: 2, cat: 'writing', price: 450, h: 200 },
  ],
  [
    { title: 'Product photography on a white background', who: 'Jaco V.', tone: 5, cat: 'photography', price: 900, h: 300 },
    { title: 'Responsive React landing page', who: 'Sipho D.', tone: 2, cat: 'development', price: 3500, h: 190 },
    { title: 'Instagram content calendar — 30 posts', who: 'Zanele B.', tone: 3, cat: 'marketing', price: 1500, h: 190 },
  ],
  [
    { title: 'Grade 12 maths tutoring, online', who: 'Thandi K.', tone: 1, cat: 'tutoring', price: 250, h: 170 },
    { title: '60-second 2D explainer animation', who: 'Kayla R.', tone: 2, cat: 'video-animation', price: 4200, h: 280 },
    { title: 'Android app bug fixes in Kotlin', who: 'Ayanda M.', tone: 1, cat: 'development', price: 800, h: 190 },
  ],
];



// ----------------------------------------------------------------//
// One sample gig card in the artwork.
function ShowcaseCard({ card })
{
  return (
    <div className="showcase-card">
      <CoverImage category={card.cat} iconSize={56} className="showcase-card__cover" style={{ height: card.h }}>
        {card.price ? <span className="price-tag">{formatFromPrice(card.price)}</span> : null}
      </CoverImage>
      <div className="showcase-card__body">
        <p className="card-title">{card.title}</p>
        <p className="showcase-card__who">
          <Avatar name={card.who} tone={card.tone} size={22} />
          {card.who}
        </p>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// Artwork for the login and client sign-up pages: a wall of sample gig cards under a headline.
export function ClientShowcase({ title = 'Book local freelancers by the package', text })
{
  return (
    <div className="auth-showcase">
      <div className="showcase-grid" aria-hidden="true">
        {COLUMNS.map((col, i) => (
          <div key={i} className={`showcase-col showcase-col--${i + 1}`}>
            {col.map((card) => (
              <ShowcaseCard key={card.title} card={card} />
            ))}
          </div>
        ))}
      </div>
      <div className="auth-showcase__copy">
        <h2 className="auth-showcase__title">{title}</h2>
        <p className="auth-showcase__text">
          {text || 'Compare Basic, Standard and Premium, see the price in rands up front, and keep a receipt for every booking.'}
        </p>
      </div>
    </div>
  );
}



/**=========================================================================**/
// Sample bookings for the freelancer artwork.
const INCOME_ROWS = [
  { who: 'Nomsa K.', status: 'confirmed', amount: 2400 },
  { who: 'Sizwe M.', status: 'confirmed', amount: 1600 },
  { who: 'Thabo R.', status: 'completed', amount: 500 },
];



// ----------------------------------------------------------------//
// Artwork for the freelancer sign-up page: a sample live gig, a new booking notice and recent income.
export function FreelancerShowcase()
{
  const design = getCategory('design');

  return (
    <div className="auth-showcase">
      <div className="fl-showcase" aria-hidden="true">
        <div className="fl-showcase__gig">
          <CoverImage category={design.slug} iconSize={64} className="fl-showcase__cover">
            <span className="price-tag">{formatFromPrice(1200)}</span>
            <StatusBadge status="live" size="sm" className="fl-showcase__live" />
          </CoverImage>
          <div className="fl-showcase__gig-body">
            <p className="overline">Design</p>
            <p className="fl-showcase__gig-title">Logo &amp; brand identity for small businesses</p>
            <p className="showcase-card__who">
              <Avatar name="Lerato M." tone={0} size={28} />
              Lerato M.
            </p>
          </div>
        </div>

        <div className="fl-showcase__notif">
          <Avatar name="Nomsa K." tone={1} size={40} />
          <div>
            <p className="fl-showcase__notif-label">New booking · just now</p>
            <p className="fl-showcase__notif-text">Nomsa K. booked your Standard package</p>
            <p className="fl-showcase__notif-meta">{formatMoney(2400)} · starts 14 Oct 2026</p>
          </div>
        </div>

        <div className="fl-showcase__income">
          <div className="fl-showcase__income-head">
            <p className="card-title">Bookings &amp; income</p>
            <p className="fl-showcase__month">October 2026</p>
          </div>
          {INCOME_ROWS.map((row) => (
            <div key={row.who} className="fl-showcase__row">
              <span>{row.who}</span>
              <StatusBadge status={row.status} size="sm" />
              <span className="fl-showcase__amount">{formatMoney(row.amount)}</span>
            </div>
          ))}
          <div className="fl-showcase__row fl-showcase__row--total">
            <span>This month</span>
            <span className="fl-showcase__amount">{formatMoney(5700)}</span>
          </div>
        </div>
      </div>
      <div className="auth-showcase__copy">
        <h2 className="auth-showcase__title">List your skills and get booked</h2>
        <p className="auth-showcase__text">
          Set your own packages and prices in rands, preview your gig the way clients see it, and track every booking in one
          place.
        </p>
      </div>
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
