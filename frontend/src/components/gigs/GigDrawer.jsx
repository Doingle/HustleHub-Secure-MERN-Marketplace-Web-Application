//-----------------------------------------------------------
//GigDrawer.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { Modal } from '../ui/Modal';
import { GigPanel } from './GigPanel';

// ----------------------------------------------------------------//
// Slide-in drawer that shows a gig's details over the current page.
export function GigDrawer({ gigId, onClose, linkFor })
{
  const [localId, setLocalId] = useState(null);
  const current = linkFor ? gigId : localId || gigId;

  return (
    <Modal layout="drawer" onClose={onClose}>
      <GigPanel
        key={current}
        gigId={current}
        onClose={onClose}
        linkFor={linkFor}
        onSelectGig={linkFor ? undefined : setLocalId}
        variant="drawer"
      />
    </Modal>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
