//-----------------------------------------------------------
//States.jsx
//-----------------------------------------------------------

import { Lock, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';

// ----------------------------------------------------------------//
// Spinner with a label for screen readers, shown while something loads.
export function LoadingBlock({ label = 'Loading' })
{
  return (
    <div className="loading-block" role="status">
      <span className="spinner" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </div>
  );
}



// ----------------------------------------------------------------//
// SERVER ERROR (500) — "This is on our side, not yours."
export function ServerErrorState({ error, onRetry, compact = false })
{
  const reference = error?.requestId || (error?.isNetworkError ? 'ERR-OFFLINE' : 'ERR-UNKNOWN');

  const body = (
    <div className="state" role="alert">
      <h2 className="state__title">
        <TriangleAlert size={22} color="var(--danger)" aria-hidden="true" />
        We couldn’t load this page
      </h2>
      <p className="state__text">
        {error?.isNetworkError
          ? 'We couldn’t reach the server. Check your connection, then try again.'
          : 'This is on our side, not yours. Try again in a moment. If it keeps happening, contact support and quote this reference:'}
      </p>
      {!error?.isNetworkError ? <span className="code-chip">{reference}</span> : null}
      {onRetry ? (
        <div className="state__actions">
          <button type="button" className="btn btn--primary" onClick={onRetry}>
            Try again
          </button>
        </div>
      ) : null}
    </div>
  );

  if (compact)
    return body;

  return (
    <div className="state-page">
      <div className="state-card">{body}</div>
    </div>
  );
}



// ----------------------------------------------------------------//
// ACCESS DENIED (403)
export function ForbiddenState({ title = 'You can’t open this page', text, backTo = '/', backLabel = 'Back to explore' })
{
  return (
    <div className="state-page">
      <div className="state-card">
        <div className="state" role="alert">
          <h1 className="state__title">
            <Lock size={22} aria-hidden="true" />
            {title}
          </h1>
          <p className="state__text">{text}</p>
          <div className="state__actions">
            <Link to={backTo} className="btn btn--secondary">
              {backLabel}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}



// ----------------------------------------------------------------//
// Shows the right state for an ApiError: 403, 404 or server error.
export function ErrorState({ error, onRetry, backTo, backLabel })
{
  if (error?.status === 403)
  {
    return <ForbiddenState title="You can’t open this" text={error.message} backTo={backTo} backLabel={backLabel} />;
  }

  if (error?.status === 404)
  {
    return (
      <div className="state-page">
        <div className="state-card">
          <div className="state">
            <h1 className="state__title">We can’t find that</h1>
            <p className="state__text">{error.message}</p>
            <div className="state__actions">
              <Link to={backTo || '/'} className="btn btn--secondary">
                {backLabel || 'Go home'}
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <ServerErrorState error={error} onRetry={onRetry} />;
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
