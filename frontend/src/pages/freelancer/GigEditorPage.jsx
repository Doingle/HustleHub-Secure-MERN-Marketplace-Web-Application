//-----------------------------------------------------------
//GigEditorPage.jsx
//-----------------------------------------------------------

import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CircleAlert, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import { gigsApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useToast } from '../../context/ToastContext';
import { CATEGORIES, getCategory } from '../../constants/categories';
import { formatMoney, formatTime } from '../../utils/format';
import { loadImageRatio } from '../../utils/images';
import { feeForRand } from '../../utils/platformFee';
import {
  LIMITS,
  fieldErrorsFromApi,
  stripHtml,
  validateCoverUrl,
  validateDelivery,
  validatePrice,
  validateRevisions,
  validateSafeText,
  validateTag,
} from '../../utils/validation';
import { Avatar } from '../../components/ui/Avatar';
import { CoverImage } from '../../components/ui/CoverImage';
import { Field } from '../../components/ui/Field';
import { ErrorState, ForbiddenState, LoadingBlock } from '../../components/ui/States';

const EXTRA_PACKAGES = ['standard', 'premium'];
const blankPackage = (id) => ({ id, price: '', deliveryDays: '', revisions: '', features: [] });



// ----------------------------------------------------------------//
// Turns a saved gig (or nothing, for a new one) into the editor's form values.
function toForm(gig)
{
  if (!gig)
  {
    return {
      title: '',
      category: '',
      description: '',
      tags: [],
      images: [],
      coverRatio: 0.8,
      packages: [{ id: 'basic', price: '', deliveryDays: '', revisions: '', features: [] }],
    };
  }

  return {
    title: gig.title,
    category: gig.category,
    description: gig.description,
    tags: gig.tags,
    images: gig.images,
    coverRatio: gig.coverRatio,
    packages: gig.packages.map((p) =>
    ({
      id: p.id,
      price: p.price ?? '',
      deliveryDays: p.deliveryDays ?? '',
      revisions: p.revisions ?? '',
      features: p.features || [],
    })),
  };
}

const toInt = (v) => (String(v).trim() === '' ? null : Number(String(v).trim()));



// ----------------------------------------------------------------//
// Checks the form and returns an error message per field. Publishing is stricter than saving a draft.
function validateForm(form, { forPublish })
{
  const errors = {};
  errors.title = validateSafeText(form.title, { label: 'gig title', min: LIMITS.gigTitleMin, max: LIMITS.gigTitleMax });
  errors.category = form.category ? null : 'Choose a category.';

  if (forPublish)
  {
    const desc = stripHtml(form.description).trim();

    errors.description =
      desc.length < LIMITS.gigDescriptionMin
        ? `Describe your gig in at least ${LIMITS.gigDescriptionMin} characters.`
        : desc.length > LIMITS.gigDescriptionMax
          ? `Use ${LIMITS.gigDescriptionMax} characters or fewer.`
          : null;
  }

  for (const p of form.packages)
  {
    const check = (value, fn) => (forPublish || String(value).trim() !== '' ? fn(value) : null);
    errors[`packages.${p.id}.price`] = check(p.price, validatePrice);
    errors[`packages.${p.id}.deliveryDays`] = check(p.deliveryDays, validateDelivery);
    errors[`packages.${p.id}.revisions`] = String(p.revisions).trim() === '' ? null : validateRevisions(p.revisions);
  }

  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v));
}



// ----------------------------------------------------------------//
// Live preview of how the gig's card will look in the explore feed.
function FeedPreview({ form, owner })
{
  const { formatFrom } = useCurrency();
  const category = form.category ? getCategory(form.category) : null;
  const price = Number(form.packages[0]?.price);
  const validPrice = !validatePrice(form.packages[0]?.price) ? price : null;
  const cover = form.images[0];

  return (
    <div className="preview">
      <p className="overline">Feed preview</p>
      <div className="preview__card" aria-hidden="true">
        <CoverImage
          src={cover?.src}
          category={form.category}
          emptyLabel="No cover yet"
          className="preview__cover"
          style={{ aspectRatio: cover ? form.coverRatio : 0.8 }}
          width={500}
        >
          <span className="price-tag">{formatFrom(validPrice)}</span>
        </CoverImage>
        <p className="overline gig-card__cat">{category?.label || 'Category'}</p>
        <p className="card-title gig-card__title">{form.title.trim() || 'Your gig title'}</p>
        <p className="gig-card__who">
          <Avatar name={owner.displayName} tone={owner.tone} size={26} />
          {owner.displayName}
        </p>
      </div>
      <p className="caption preview__note">Clients see this card once the gig is published. Only you can edit or delete it.</p>
    </div>
  );
}



// ----------------------------------------------------------------//
// What the freelancer takes home from one booking of this package, once the HustleHub+ fee is taken.
function PayoutPreview({ pkg })
{
  if (validatePrice(pkg.price))
    return null;

  const price = Number(pkg.price);
  const { percent, fee, earnings } = feeForRand(price);
  const name = pkg.id[0].toUpperCase() + pkg.id.slice(1);

  return (
    <div className="payout">
      <div>
        <p className="payout__label">You receive per {name} booking</p>
        <p className="payout__amount">{formatMoney(earnings, { cents: true })}</p>
      </div>
      <dl className="payout__split">
        <div>
          <dt>Client pays</dt>
          <dd>{formatMoney(price, { cents: true })}</dd>
        </div>
        <div>
          <dt>HustleHub+ fee ({percent}%)</dt>
          <dd>− {formatMoney(fee, { cents: true })}</dd>
        </div>
      </dl>
    </div>
  );
}



// ----------------------------------------------------------------//
// The inputs for one package: price, delivery time, revisions and what is included.
function PackageFields({ pkg, errors, show, onChange, onBlur, title, onRemove })
{
  const err = (field) => (show(`packages.${pkg.id}.${field}`) ? errors[`packages.${pkg.id}.${field}`] : null);

  return (
    <div className="package-fields">
      {title ? (
        <div className="package-fields__head">
          <h3 className="field-label">{title}</h3>
          {onRemove ? (
            <button type="button" className="text-btn text-btn--danger" onClick={onRemove}>
              <Trash2 size={15} aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="package-fields__row">
        <Field id={`pkg-${pkg.id}-price`} label="Price" hint="R 50 to R 100 000" error={err('price')} className="package-fields__price">
          {(a11y) => (
            <div className="affix">
              <span className="affix__text affix__text--prefix" aria-hidden="true">
                R
              </span>
              <input
                {...a11y}
                className="input"
                inputMode="numeric"
                maxLength={6}
                value={pkg.price}
                onChange={(e) => onChange({ price: e.target.value.replace(/[^\d]/g, '') })}
                onBlur={() => onBlur(`packages.${pkg.id}.price`)}
              />
            </div>
          )}
        </Field>
        <Field id={`pkg-${pkg.id}-delivery`} label="Delivery" hint="1 to 90 days" error={err('deliveryDays')} className="package-fields__delivery">
          {(a11y) => (
            <div className="affix affix--suffix">
              <input
                {...a11y}
                className="input"
                inputMode="numeric"
                maxLength={2}
                value={pkg.deliveryDays}
                onChange={(e) => onChange({ deliveryDays: e.target.value.replace(/[^\d]/g, '') })}
                onBlur={() => onBlur(`packages.${pkg.id}.deliveryDays`)}
              />
              <span className="affix__text affix__text--suffix" aria-hidden="true">
                days
              </span>
            </div>
          )}
        </Field>
        <Field id={`pkg-${pkg.id}-revisions`} label="Revisions" error={err('revisions')} className="package-fields__revisions">
          {(a11y) => (
            <input
              {...a11y}
              className="input"
              inputMode="numeric"
              maxLength={2}
              placeholder="No limit"
              value={pkg.revisions}
              onChange={(e) => onChange({ revisions: e.target.value.replace(/[^\d]/g, '') })}
              onBlur={() => onBlur(`packages.${pkg.id}.revisions`)}
            />
          )}
        </Field>
      </div>
      <PayoutPreview pkg={pkg} />
    </div>
  );
}



// ----------------------------------------------------------------//
// The gig editor form: details, cover image link, tags and packages, with save draft and publish.
function GigForm({ gig, owner })
{
  const navigate = useNavigate();
  const toast = useToast();
  const isNew = !gig;
  const [gigId, setGigId] = useState(gig?.id || null);
  const [status, setStatus] = useState(gig?.status || 'draft');
  const [savedAt, setSavedAt] = useState(gig?.updatedAt || null);
  const [form, setForm] = useState(() => toForm(gig));
  const [touched, setTouched] = useState({});
  const [showAll, setShowAll] = useState(false);
  const [serverErrors, setServerErrors] = useState({});
  const [saving, setSaving] = useState(null); // 'draft' | 'publish'
  const [dirty, setDirty] = useState(false);
  const [coverLink, setCoverLink] = useState(() => gig?.images?.[0]?.src || '');
  const [coverCheck, setCoverCheck] = useState({ busy: false, error: null });
  const coverCheckId = useRef(0);
  const [tagDraft, setTagDraft] = useState(null);
  const [tagError, setTagError] = useState(null);

  const publishErrors = useMemo(() => validateForm(form, { forPublish: true }), [form]);
  const errors = { ...publishErrors, ...serverErrors };
  const problems = Object.keys(publishErrors).length;
  const show = (key) => showAll || touched[key] || Boolean(serverErrors[key]);
  const visibleError = (key) => (show(key) ? errors[key] : null);

  useEffect(() =>
  {
    if (!dirty)
      return undefined;

    const warn = (e) =>
    {
      e.preventDefault();
      e.returnValue = '';
    };

    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  function update(changes)
  {
    setForm((f) => ({ ...f, ...changes }));
    setDirty(true);

    if (Object.keys(serverErrors).length)
    {
      setServerErrors((s) =>
      {
        const next = { ...s };
        Object.keys(changes).forEach((k) => delete next[k]);
        return next;
      });
    }
  }

  const touch = (key) => setTouched((t) => ({ ...t, [key]: true }));

  function updatePackage(id, changes)
  {
    update({ packages: form.packages.map((p) => (p.id === id ? { ...p, ...changes } : p)) });
  }

  // Checks the typed cover link really loads as an image, and reads its shape for the feed card.
  // → the form changes to make ({} when the link hasn't changed), or null when it can't be used.
  async function resolveCover()
  {
    const link = coverLink.trim();
    const id = ++coverCheckId.current;

    if (link === (form.images[0]?.src || ''))
    {
      setCoverCheck({ busy: false, error: null });
      return {};
    }

    if (!link)
    {
      setCoverCheck({ busy: false, error: null });
      return { images: form.images.slice(1) };
    }

    const err = validateCoverUrl(link);

    if (err)
    {
      setCoverCheck({ busy: false, error: err });
      return null;
    }

    setCoverCheck({ busy: true, error: null });

    try
    {
      const ratio = await loadImageRatio(link);

      if (id !== coverCheckId.current)
        return null; // a newer check replaced this one

      setCoverCheck({ busy: false, error: null });

      return {
        images: [{ src: link, alt: form.title.trim() || 'Gig cover' }, ...form.images.slice(1)],
        coverRatio: Math.min(1.33, Math.max(0.75, ratio)),
      };
    }
    catch
    {
      if (id === coverCheckId.current)
      {
        setCoverCheck(
        {
          busy: false,
          error: 'We couldn’t load an image from that link. Check that it opens in your browser and goes straight to the picture.',
        });
      }

      return null;
    }
  }

  async function applyCover()
  {
    const changes = await resolveCover();

    if (changes && Object.keys(changes).length)
      update(changes);
  }

  function removeCover()
  {
    coverCheckId.current += 1; // ignore a check that's still running
    setCoverLink('');
    setCoverCheck({ busy: false, error: null });
    update({ images: form.images.slice(1) });
  }

  function addTag()
  {
    const err = validateTag(tagDraft || '', form.tags);

    if (err)
    {
      setTagError(err);
      return;
    }

    update({ tags: [...form.tags, tagDraft.trim().toLowerCase()] });
    setTagDraft(null);
    setTagError(null);
  }

  function focusFirstProblem()
  {
    setShowAll(true);
    const key = Object.keys(publishErrors)[0];

    const idMap =
    {
      title: 'gig-title',
      category: 'gig-category',
      description: 'gig-description',
    };

    const [, pkgId, field] = key?.split('.') || [];
    const id = idMap[key] || (pkgId ? `pkg-${pkgId}-${field === 'deliveryDays' ? 'delivery' : field}` : null);
    const el = id && document.getElementById(id);
    el?.focus();
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }

  async function save(nextStatus)
  {
    const forPublish = nextStatus === 'live';
    const errs = validateForm(form, { forPublish });

    if (Object.keys(errs).length)
    {
      setShowAll(true);

      if (forPublish)
        focusFirstProblem();
      else
      {
        const first = Object.keys(errs)[0];
        setTouched((t) => ({ ...t, [first]: true }));
        toast.show('Add a title and category to save a draft.', { tone: 'error' });
      }

      return;
    }

    setSaving(forPublish ? 'publish' : 'draft');
    // A link typed just before pressing save is checked first, so it's never silently left out.
    const coverChanges = await resolveCover();

    if (!coverChanges)
    {
      setSaving(null);
      document.getElementById('gig-cover')?.focus();
      return;
    }

    if (Object.keys(coverChanges).length)
      update(coverChanges);

    const { images, coverRatio } = { ...form, ...coverChanges };

    const payload =
    {
      title: form.title.trim(),
      category: form.category,
      description: stripHtml(form.description).trim(),
      tags: form.tags,
      images: images.map((im, i) => ({ src: im.src, alt: i === 0 ? form.title.trim() || im.alt : im.alt })),
      coverRatio,
      status: nextStatus,
      packages: form.packages.map((p) =>
      ({
        id: p.id,
        price: toInt(p.price),
        deliveryDays: toInt(p.deliveryDays),
        revisions: toInt(p.revisions),
        features: p.features,
      })),
    };

    setServerErrors({});

    try
    {
      const { gig: saved } = gigId ? await gigsApi.update(gigId, payload) : await gigsApi.create(payload);
      setDirty(false);
      setStatus(saved.status);
      setSavedAt(saved.updatedAt);

      if (forPublish)
      {
        toast.show(status === 'live' ? 'Changes saved. Your gig is live.' : 'Your gig is live. Clients can book it now.', { tone: 'success' });
        navigate('/freelancer/gigs');
        return;
      }

      if (!gigId)
      {
        setGigId(saved.id);
        navigate(`/freelancer/gigs/${saved.id}/edit`, { replace: true, state: { gig: saved } });
      }

      toast.show(status === 'live' ? 'Moved to drafts. Clients can’t see it now.' : 'Draft saved.', { tone: 'success' });
    }
    catch (err)
    {
      if (err.status === 400)
      {
        setServerErrors(fieldErrorsFromApi(err));
        setShowAll(true);
      }
      else
      {
        toast.show(err.message, { tone: 'error' });
      }
    }
    finally
    {
      setSaving(null);
    }
  }

  const isLive = status === 'live';
  const extraIds = form.packages.filter((p) => p.id !== 'basic').map((p) => p.id);
  const missingExtras = EXTRA_PACKAGES.filter((id) => !extraIds.includes(id));
  const basic = form.packages.find((p) => p.id === 'basic');
  const cover = form.images[0];
  const coverError = coverCheck.error || serverErrors['images.0.src'] || null;
  const descriptionLength = form.description.length;

  return (
    <div className="editor">
      <header className="editor-bar">
        <div className="editor-bar__left">
          <Link to="/freelancer/gigs" className="icon-btn" aria-label="Back to my gigs">
            <ArrowLeft size={20} aria-hidden="true" />
          </Link>
          <div>
            <h1 className="editor-bar__title">{isNew && !gigId ? 'Create a gig' : 'Edit gig'}</h1>
            <p className="caption">
              {isLive ? 'Live' : 'Draft'} · {savedAt ? `saved at ${formatTime(savedAt)}` : 'not saved yet'}
              {dirty ? ' · unsaved changes' : ''}
            </p>
          </div>
        </div>
        <div className="editor-bar__actions">
          {problems > 0 ? (
            <button type="button" className="link editor-bar__problems" onClick={focusFirstProblem}>
              <CircleAlert size={16} aria-hidden="true" />
              Fix {problems} problem{problems === 1 ? '' : 's'} to publish
            </button>
          ) : null}
          <button type="button" className="btn btn--secondary" onClick={() => save('draft')} disabled={Boolean(saving)}>
            {saving === 'draft' ? 'Saving…' : isLive ? 'Move to drafts' : 'Save draft'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => save('live')}
            aria-disabled={problems > 0 || Boolean(saving)}
            disabled={Boolean(saving)}
          >
            {saving === 'publish' ? 'Publishing…' : isLive ? 'Save changes' : 'Publish gig'}
          </button>
        </div>
      </header>

      <div className="editor__body">
        <form className="editor__form" onSubmit={(e) => e.preventDefault()} noValidate>
          <div className="cover-field">
            <div className="cover-field__thumb">
              {cover ? (
                <CoverImage src={cover.src} alt="" category={form.category} className="cover-field__img" width={300} />
              ) : (
                <ImagePlus size={24} aria-hidden="true" />
              )}
              {coverCheck.busy ? (
                <span className="cover-field__busy">
                  <span className="spinner" aria-hidden="true" />
                </span>
              ) : null}
            </div>
            <div className="cover-field__body">
              <Field
                id="gig-cover"
                label="Cover image link"
                hint={
                  coverCheck.busy
                    ? 'Checking the image…'
                    : 'Paste an https:// link to a JPG or PNG. Portrait (4:5) images fill the feed card best.'
                }
                error={coverError}
              >
                {(a11y) => (
                  <input
                    {...a11y}
                    type="url"
                    inputMode="url"
                    className="input"
                    placeholder="https://example.com/cover.jpg"
                    autoComplete="off"
                    spellCheck={false}
                    value={coverLink}
                    onChange={(e) =>
                    {
                      setCoverLink(e.target.value);
                      setDirty(true);
                      setCoverCheck((c) => (c.error ? { ...c, error: null } : c));

                      if (serverErrors['images.0.src'])
                        setServerErrors(({ 'images.0.src': _, ...rest }) => rest);
                    }}
                    onBlur={applyCover}
                    onKeyDown={(e) =>
                    {
                      if (e.key === 'Enter')
                      {
                        e.preventDefault();
                        applyCover();
                      }
                    }}
                  />
                )}
              </Field>
              {cover ? (
                <button type="button" className="text-btn text-btn--danger cover-field__remove" onClick={removeCover}>
                  <Trash2 size={15} aria-hidden="true" />
                  Remove cover
                </button>
              ) : null}
            </div>
          </div>

          <Field id="gig-title" label="Gig title" error={visibleError('title')} count={form.title.length} max={LIMITS.gigTitleMax}>
            {(a11y) => (
              <input
                {...a11y}
                className="input"
                maxLength={LIMITS.gigTitleMax}
                placeholder="Logo design for small businesses"
                value={form.title}
                onChange={(e) => update({ title: e.target.value })}
                onBlur={() => touch('title')}
              />
            )}
          </Field>

          <Field id="gig-category" label="Category" error={visibleError('category')} className="editor__category">
            {(a11y) => (
              <select {...a11y} className="input" value={form.category} onChange={(e) => update({ category: e.target.value })} onBlur={() => touch('category')}>
                <option value="" disabled>
                  Choose a category
                </option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            )}
          </Field>

          <Field
            id="gig-description"
            label="Description"
            hint="Plain text only. HTML is removed."
            error={visibleError('description')}
            count={descriptionLength}
            max={LIMITS.gigDescriptionMax}
          >
            {(a11y) => (
              <textarea
                {...a11y}
                className="input"
                rows={4}
                maxLength={LIMITS.gigDescriptionMax}
                placeholder="What do clients get, and who is it for?"
                value={form.description}
                onChange={(e) => update({ description: e.target.value })}
                onBlur={() => touch('description')}
              />
            )}
          </Field>

          <section className="editor__section" aria-labelledby="starting-package">
            <h2 id="starting-package" className="editor__h">
              Starting package
            </h2>
            <p className="caption editor__sub">This is the “From” price clients see on your feed card.</p>
            <PackageFields pkg={basic} errors={errors} show={show} onBlur={touch} onChange={(c) => updatePackage('basic', c)} />
          </section>

          <section className="editor__section" aria-labelledby="more-packages">
            <h2 id="more-packages" className="editor__h">
              More packages
            </h2>
            <p className="caption editor__sub">Offer bigger versions of the same gig. Clients compare packages side by side.</p>
            {form.packages
              .filter((p) => p.id !== 'basic')
              .map((p) => (
                <PackageFields
                  key={p.id}
                  pkg={p}
                  title={p.id === 'standard' ? 'Standard' : 'Premium'}
                  errors={errors}
                  show={show}
                  onBlur={touch}
                  onChange={(c) => updatePackage(p.id, c)}
                  onRemove={() => update({ packages: form.packages.filter((x) => x.id !== p.id) })}
                />
              ))}
            {missingExtras.length ? (
              <div className="btn-row">
                {missingExtras.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className="btn btn--tertiary btn--sm"
                    onClick={() =>
                      update(
                      {
                        packages: [...form.packages, blankPackage(id)].sort(
                          (a, b) => ['basic', 'standard', 'premium'].indexOf(a.id) - ['basic', 'standard', 'premium'].indexOf(b.id),
                        ),
                      })
                    }
                  >
                    <Plus size={16} aria-hidden="true" />
                    Add {id === 'standard' ? 'Standard' : 'Premium'} package
                  </button>
                ))}
              </div>
            ) : null}
          </section>

          <div className="field">
            <p className="field-label" id="tags-label">
              Tags <span className="field__label-extra">(help clients find this gig in search)</span>
            </p>
            <div className="tags" role="group" aria-labelledby="tags-label">
              {form.tags.map((t) => (
                <span key={t} className="tag">
                  {t}
                  <button type="button" className="tag__x" onClick={() => update({ tags: form.tags.filter((x) => x !== t) })} aria-label={`Remove tag ${t}`}>
                    <X size={14} aria-hidden="true" />
                  </button>
                </span>
              ))}
              {tagDraft !== null ? (
                <span className="tag-input">
                  <input
                    className="input"
                    autoFocus
                    aria-label="New tag"
                    maxLength={LIMITS.tagLength}
                    value={tagDraft}
                    onChange={(e) =>
                    {
                      setTagDraft(e.target.value);
                      setTagError(null);
                    }}
                    onKeyDown={(e) =>
                    {
                      if (e.key === 'Enter')
                      {
                        e.preventDefault();
                        addTag();
                      }

                      if (e.key === 'Escape')
                      {
                        setTagDraft(null);
                        setTagError(null);
                      }
                    }}
                    onBlur={() => (tagDraft.trim() ? addTag() : setTagDraft(null))}
                  />
                </span>
              ) : form.tags.length < LIMITS.tagMax ? (
                <button type="button" className="btn btn--tertiary btn--sm tag-add" onClick={() => setTagDraft('')}>
                  <Plus size={16} aria-hidden="true" />
                  Add tag
                </button>
              ) : null}
            </div>
            {tagError ? (
              <p className="field__error" role="alert">
                <CircleAlert size={14} aria-hidden="true" />
                {tagError}
              </p>
            ) : null}
          </div>
        </form>

        <aside className="editor__aside">
          <FeedPreview form={form} owner={owner} />
        </aside>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// Loads the gig being edited (or starts a new one) and makes sure only its owner can open the editor.
export default function GigEditorPage()
{
  const { id } = useParams();
  const { user } = useAuth();
  const location = useLocation();
  // After the first "Save draft" we navigate here with the saved gig, so no refetch is needed.
  const passed = id && location.state?.gig?.id === id ? location.state.gig : null;
  const [state, setState] = useState({ id: null, gig: null, error: null });

  useEffect(() =>
  {
    if (!id || passed)
      return undefined;

    let active = true;

    gigsApi.get(id).then(
      ({ gig }) => active && setState({ id, gig, error: null }),
      (error) => active && setState({ id, gig: null, error }),
    );

    return () =>
    {
      active = false;
    };
  }, [id, passed]);

  const gig = passed || (state.id === id ? state.gig : null);
  const loading = Boolean(id) && !passed && state.id !== id;

  if (loading)
    return <LoadingBlock label="Loading gig" />;

  if (id && !passed && state.error)
    return <ErrorState error={state.error} backTo="/freelancer/gigs" backLabel="Back to my gigs" />;

  if (gig && gig.owner.id !== user.id)
  {
    return (
      <ForbiddenState
        title="You can’t edit this gig"
        text="Only the freelancer who created a gig can change it. If you think this is a mistake, contact an admin."
        backTo="/freelancer/gigs"
        backLabel="Back to my gigs"
      />
    );
  }

  if (gig?.status === 'removed')
  {
    return (
      <ForbiddenState
        title="This gig was removed"
        text="An admin removed this gig for breaking the rules, so it can’t be edited. Contact an admin if you think this is a mistake."
        backTo="/freelancer/gigs"
        backLabel="Back to my gigs"
      />
    );
  }

  return <GigForm key={id || 'new'} gig={gig} owner={user} />;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
