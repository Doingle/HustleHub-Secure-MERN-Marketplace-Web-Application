//-----------------------------------------------------------
//GigCard.jsx
//-----------------------------------------------------------

import { Link } from 'react-router-dom';
import { getCategory } from '../../constants/categories';
import { useCurrency } from '../../context/CurrencyContext';
import { Avatar } from '../ui/Avatar';
import { CoverImage } from '../ui/CoverImage';

// ----------------------------------------------------------------//
// Explore feed card. `compact` is the slimmer version shown while the side panel is open.
export function GigCard({ gig, to, selected = false, compact = false, onClick })
{
  const category = getCategory(gig.category);
  const { formatFrom } = useCurrency();

  return (
    <Link
      to={to}
      className={`gig-card ${selected ? 'is-selected' : ''} ${compact ? 'gig-card--compact' : ''}`}
      aria-current={selected ? 'true' : undefined}
      onClick={onClick}
    >
      <CoverImage
        src={gig.coverUrl}
        alt=""
        category={gig.category}
        className="gig-card__cover"
        style={{ aspectRatio: gig.coverRatio || 0.8 }}
        width={600}
        widths={[400, 700]}
        sizes="(max-width: 720px) 50vw, 300px"
      >
        <span className="price-tag">{formatFrom(gig.fromPrice)}</span>
        {selected ? <span className="open-tag">Open</span> : null}
      </CoverImage>
      {!compact ? <p className="overline gig-card__cat">{category.label}</p> : null}
      <p className="card-title gig-card__title">{gig.title}</p>
      {compact ? (
        <p className="gig-card__who-text">{gig.owner.displayName}</p>
      ) : (
        <p className="gig-card__who">
          <Avatar name={gig.owner.displayName} tone={gig.owner.tone} size={26} />
          {gig.owner.displayName}
        </p>
      )}
    </Link>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
