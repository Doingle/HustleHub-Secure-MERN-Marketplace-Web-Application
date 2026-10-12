//-----------------------------------------------------------
//ErrorBoundary.jsx
//-----------------------------------------------------------

import { Component } from 'react';
import { ServerErrorState } from './States';

// ----------------------------------------------------------------//
// Catches a crash while rendering and shows the server error screen with a reference code instead of a blank page.
export class ErrorBoundary extends Component
{
  state = { error: null };

  static getDerivedStateFromError(error)
  {
    const requestId = `ERR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    return { error: { requestId, original: error } };
  }

  componentDidCatch(error, info)
  {
    console.error(`[ui] ${this.state.error?.requestId ?? ''}`, error, info.componentStack);
  }

  render()
  {
    if (this.state.error)
    {
      return <ServerErrorState error={this.state.error} onRetry={() => window.location.reload()} />;
    }

    return this.props.children;
  }
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
