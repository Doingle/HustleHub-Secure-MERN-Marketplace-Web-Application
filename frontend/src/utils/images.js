const PEXELS_HOST = 'https://images.pexels.com/';

export function imageUrl(src, width = 600) {
  if (!src) return '';
  if (src.startsWith(PEXELS_HOST)) {
    return `${src.split('?')[0]}?auto=compress&cs=tinysrgb&fit=crop&w=${width}`;
  }
  return src;
}

export function imageSrcSet(src, widths = [400, 800]) {
  if (!src || !src.startsWith(PEXELS_HOST)) return undefined;
  return widths.map((w) => `${imageUrl(src, w)} ${w}w`).join(', ');
}
. */
export function fileToDataUrl(file, maxSize = 1000) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file is not a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve({
          url: canvas.toDataURL('image/jpeg', 0.85),
          ratio: img.width / img.height,
        });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}