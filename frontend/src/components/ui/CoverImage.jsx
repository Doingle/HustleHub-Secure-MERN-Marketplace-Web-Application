//-----------------------------------------------------------
//CoverImage.jsx
//-----------------------------------------------------------

import { useState } from 'react';
import { FileText } from 'lucide-react';
import { getCategory } from '../../constants/categories';
import { imageSrcSet, imageUrl } from '../../utils/images';

// ----------------------------------------------------------------//
// A gig's cover image, with a category-coloured placeholder while it loads, if it fails or when there is none.
export function CoverImage({
  src,
  alt = '',
  category,
  width = 600,
  sizes,
  widths,
  iconSize = 40,
  emptyLabel,
  muted = false,
  className = '',
  style,
  children,
})
{
  const [failedSrc, setFailedSrc] = useState(null);
  const [loadedSrc, setLoadedSrc] = useState(null);
  const cat = getCategory(category);
  // Drafts without a cover use a neutral grey and a document icon.
  const Icon = muted && !src ? FileText : cat.icon;
  const showImage = src && failedSrc !== src;
  const background = (emptyLabel || muted) && !src ? 'var(--fill)' : cat.color;

  return (
    <div className={`cover ${className}`} style={{ background, ...style }}>
      {showImage ? (
        <img
          key={src}
          src={imageUrl(src, width)}
          srcSet={widths ? imageSrcSet(src, widths) : undefined}
          sizes={sizes}
          alt={alt}
          loading="lazy"
          decoding="async"
          className={loadedSrc === src ? 'is-loaded' : ''}
          onLoad={() => setLoadedSrc(src)}
          onError={() => setFailedSrc(src)}
        />
      ) : emptyLabel ? (
        <span className="cover__empty">{emptyLabel}</span>
      ) : (
        <Icon className="cover__icon" size={iconSize} strokeWidth={1.4} aria-hidden="true" />
      )}
      {children}
    </div>
  );
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
