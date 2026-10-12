//-----------------------------------------------------------
//images.js
//-----------------------------------------------------------

const PEXELS_HOST = 'https://images.pexels.com/';



// ----------------------------------------------------------------//
// Returns the image link to load. Pexels links are asked for a compressed copy at the given width.
export function imageUrl(src, width = 600)
{
  if (!src)
    return '';

  if (src.startsWith(PEXELS_HOST))
  {
    return `${src.split('?')[0]}?auto=compress&cs=tinysrgb&fit=crop&w=${width}`;
  }

  return src;
}



// ----------------------------------------------------------------//
// Builds a srcset so the browser can pick a Pexels image size. Other hosts get none.
export function imageSrcSet(src, widths = [400, 800])
{
  if (!src || !src.startsWith(PEXELS_HOST))
    return undefined;

  return widths.map((w) => `${imageUrl(src, w)} ${w}w`).join(', ');
}



// ----------------------------------------------------------------//
// Loads an image link in the browser to prove it works → its width / height ratio.
// Rejects if the link doesn't load as an image within `timeoutMs`.
export function loadImageRatio(src, timeoutMs = 10000)
{
  return new Promise((resolve, reject) =>
  {
    const img = new Image();

    const timer = setTimeout(() =>
    {
      img.src = '';
      reject(new Error('Image took too long to load.'));
    }, timeoutMs);

    img.onload = () =>
    {
      clearTimeout(timer);

      if (img.naturalWidth && img.naturalHeight)
        resolve(img.naturalWidth / img.naturalHeight);
      else
        reject(new Error('That link is not an image.'));
    };

    img.onerror = () =>
    {
      clearTimeout(timer);
      reject(new Error('That link is not an image.'));
    };

    // A small Pexels rendition is enough to read the shape.
    img.src = imageUrl(src, 300);
  });
}

// ---------------------------------------------------- END OF FILE ----------------------------------------------------//
