//-----------------------------------------------------------
//GigPanel.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Flag, Pencil, Share, X } from 'lucide-react';
import { gigsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { useApi } from '../../hooks/useApi';
import { getCategory } from '../../constants/categories';
import { formatMoney, formatPackageTerms } from '../../utils/format';
import { Avatar } from '../ui/Avatar';
import { CoverImage } from '../ui/CoverImage';
import { ServerErrorState } from '../ui/States';
import { BookingModal } from './BookingModal';
import { ReceiptModal } from './ReceiptModal';
import { ReportGigModal } from './ReportGigModal';

// ----------------------------------------------------------------//
// Grey placeholder shown while a gig's details load.
function PanelSkeleton()
{
  return (
    <div className="gig-panel__body" aria-busy="true">
      <div className="skeleton" style={{ aspectRatio: '4 / 3', borderRadius: 16 }} />
      <div className="skeleton" style={{ height: 14, width: 80, marginTop: 24 }} />
      <div className="skeleton" style={{ height: 30, width: '85%', marginTop: 10 }} />
      <div className="skeleton" style={{ height: 30, width: '60%', marginTop: 8 }} />
      <div className="skeleton" style={{ height: 90, marginTop: 28 }} />
    </div>
  );
}



// ----------------------------------------------------------------//
// The package selected when a gig opens: Standard if the gig has one, otherwise the first.
function defaultPackage(gig)
{
  return (gig.packages.find((p) => p.id === 'standard') || gig.packages[0])?.id;
}



// ----------------------------------------------------------------//
// Gig details: shown beside the feed on Explore (variant="inline") or as a drawer
// on other pages and on phones (variant="drawer").
export function GigPanel({ gigId, onClose, linkFor, onSelectGig, variant = 'inline' })
{
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { formatPrice, formatFrom, approx } = useCurrency();
  const { data, error, loading, reload } = useApi(() => gigsApi.get(gigId), [gigId]);
  const gig = data?.gig;

  const [imageIndex, setImageIndex] = useState(0);
  const [packageId, setPackageId] = useState(null);
  const [modal, setModal] = useState(null); // 'book' | 'report' | { receipt }

  const selectedPkg = gig ? gig.packages.find((p) => p.id === (packageId || defaultPackage(gig))) : null;
  const isOwner = gig && user.id === gig.owner.id;
  const canBook = user.role === 'client' && !isOwner && gig?.status === 'live';
  const canReport = gig && !isOwner && user.role !== 'admin' && gig.status === 'live';
  const images = gig?.images?.length ? gig.images : [{ src: null, alt: '' }];
  const category = gig ? getCategory(gig.category) : null;

  async function share()
  {
    const url = `${window.location.origin}/explore?gig=${encodeURIComponent(gigId)}`;

    try
    {
      await navigator.clipboard.writeText(url);
      toast.show('Link copied. Share it with anyone who has an account.', { tone: 'success' });
    }
    catch
    {
      toast.show('Couldn’t copy the link. Copy it from the address bar instead.', { tone: 'error' });
    }
  }

  return (
    <section className={`gig-panel gig-panel--${variant}`} aria-label={gig ? gig.title : 'Gig details'}>
      <div className="gig-panel__bar">
        <div className="gig-panel__tools">
          <button type="button" className="text-btn" onClick={share} disabled={!gig}>
            <Share size={17} aria-hidden="true" />
            Share
          </button>
          {canReport ? (
            <button type="button" className="text-btn" onClick={() => setModal('report')}>
              <Flag size={17} aria-hidden="true" />
              Report
            </button>
          ) : null}
        </div>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close gig details">
          <X size={18} aria-hidden="true" />
        </button>
      </div>

      {loading && !gig ? (
        <PanelSkeleton />
      ) : error ? (
        <div className="gig-panel__body">
          {error.status === 404 ? (
            <div className="state">
              <h2 className="state__title">This gig isn’t available</h2>
              <p className="state__text">{error.message}</p>
            </div>
          ) : (
            <ServerErrorState error={error} onRetry={reload} compact />
          )}
        </div>
      ) : gig ? (
        <>
          <div className="gig-panel__body">
            <div className="gallery">
              <CoverImage
                src={images[imageIndex]?.src}
                alt={images[imageIndex]?.alt}
                category={gig.category}
                emptyLabel={gig.images.length ? undefined : 'No cover yet'}
                className="gallery__main"
                width={1000}
                widths={[600, 1000]}
                sizes="(max-width: 720px) 100vw, 440px"
                iconSize={56}
              >
                {gig.images.length > 1 ? (
                  <span className="gallery__count">
                    {imageIndex + 1} of {gig.images.length}
                  </span>
                ) : null}
              </CoverImage>
              {gig.images.length > 1 ? (
                <div className="gallery__thumbs" role="group" aria-label="Choose image">
                  {gig.images.map((im, i) => (
                    <button
                      key={im.src}
                      type="button"
                      className={`gallery__thumb ${i === imageIndex ? 'is-active' : ''}`}
                      onClick={() => setImageIndex(i)}
                      aria-label={`Image ${i + 1} of ${gig.images.length}`}
                      aria-pressed={i === imageIndex}
                    >
                      <CoverImage src={im.src} alt="" category={gig.category} width={200} iconSize={18} />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <p className="overline gig-panel__cat">{category.label}</p>
            <h2 className="gig-panel__title">{gig.title}</h2>
            <div className="gig-panel__owner">
              <Avatar name={gig.owner.displayName} tone={gig.owner.tone} size={36} />
              <p>
                <strong>{gig.owner.displayName}</strong>
              </p>
            </div>

            <hr className="divider" />
            <div className="gig-panel__section">
              <h3 className="gig-panel__h">About this gig</h3>
              <p className="gig-panel__about">{gig.description}</p>
            </div>

            <hr className="divider" />
            <div className="gig-panel__section">
              <h3 className="gig-panel__h" id={`pkg-label-${gig.id}`}>
                Choose a package
              </h3>
              <div className="packages" role="radiogroup" aria-labelledby={`pkg-label-${gig.id}`}>
                {gig.packages.map((p) =>
                {
                  const selected = selectedPkg?.id === p.id;

                  return (
                    <label key={p.id} className={`radio-card package ${selected ? 'radio-card--selected' : ''}`}>
                      <input
                        type="radio"
                        name={`package-${gig.id}`}
                        value={p.id}
                        checked={selected}
                        onChange={() => setPackageId(p.id)}
                      />
                      <span className={`radio-dot ${selected ? 'radio-dot--on' : ''}`} aria-hidden="true" />
                      <span className="package__text">
                        <span className="package__name">{p.name}</span>
                        <span className="package__terms">{formatPackageTerms(p)}</span>
                      </span>
                      <span className="package__price">{p.price ? formatPrice(p.price) : 'R —'}</span>
                    </label>
                  );
                })}
              </div>

              {selectedPkg?.features?.length ? (
                <div className="features">
                  <h4 className="features__title">What you get with {selectedPkg.name}</h4>
                  <ul className="features__list">
                    {selectedPkg.features.map((f) => (
                      <li key={f}>
                        <Check size={17} strokeWidth={2.4} aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>

            {gig.moreFromOwner?.length ? (
              <>
                <hr className="divider" />
                <div className="gig-panel__section">
                  <h3 className="gig-panel__h">More from {gig.owner.displayName}</h3>
                  <div className="more-from">
                    {gig.moreFromOwner.map((g) =>
                    {
                      const inner = (
                        <>
                          <CoverImage src={g.coverUrl} alt="" category={g.category} className="more-card__cover" width={300} iconSize={24} />
                          <span className="more-card__title clamp-2">{g.title}</span>
                          <span className="more-card__price">{formatFrom(g.fromPrice)}</span>
                        </>
                      );

                      return linkFor ? (
                        <Link key={g.id} to={linkFor(g.id)} className="more-card">
                          {inner}
                        </Link>
                      ) : (
                        <button key={g.id} type="button" className="more-card" onClick={() => onSelectGig?.(g.id)}>
                          {inner}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <div className="gig-panel__foot">
            <div className="gig-panel__foot-row">
              <div className="gig-panel__summary">
                <p className="gig-panel__terms">
                  {selectedPkg?.name} · {formatPackageTerms(selectedPkg)}
                </p>
                {/* What gets charged, always in rand, with the converted figure beside it */}
                <p className="gig-panel__price">
                  {selectedPkg?.price ? formatMoney(selectedPkg.price) : 'R —'}
                  {selectedPkg?.price && approx(selectedPkg.price) ? (
                    <span className="price-approx">{approx(selectedPkg.price)}</span>
                  ) : null}
                </p>
              </div>
              {canBook ? (
                <button type="button" className="btn btn--primary btn--lg" onClick={() => setModal('book')}>
                  Book this gig
                </button>
              ) : isOwner ? (
                <Link to={`/freelancer/gigs/${gig.id}/edit`} className="btn btn--secondary btn--lg">
                  <Pencil size={17} aria-hidden="true" />
                  Edit gig
                </Link>
              ) : null}
            </div>
            <p className="caption gig-panel__note">
              {isOwner
                ? 'This is how clients see your gig.'
                : user.role === 'client'
                  ? 'Payment is simulated. No card details are needed.'
                  : 'Only client accounts can book gigs.'}
            </p>
          </div>
        </>
      ) : null}

      {modal === 'book' && gig ? (
        <BookingModal
          gig={gig}
          pkg={selectedPkg}
          onClose={() => setModal(null)}
          onBooked={(booking) => setModal({ receipt: booking })}
        />
      ) : null}
      {modal === 'report' && gig ? <ReportGigModal gig={gig} onClose={() => setModal(null)} /> : null}
      {modal?.receipt ? (
        <ReceiptModal
          booking={modal.receipt}
          variant="confirmed"
          onClose={() => setModal(null)}
          onViewBookings={() => navigate('/bookings')}
        />
      ) : null}
    </section>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
