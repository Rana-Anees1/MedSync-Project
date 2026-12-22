/**
 * Turns a chosen photo into a small square JPEG (data URL) before it is uploaded,
 * so profile pictures stay around 20–40 KB and can be stored with the user account.
 */
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

export function resizePhoto(file, size = 256) {
  return new Promise((resolve, reject) => {
    if (!PHOTO_TYPES.includes(file.type)) { reject(new Error('Choose a JPG, PNG or WebP image')); return; }
    if (file.size > PHOTO_MAX_BYTES) { reject(new Error('The photo must be smaller than 5 MB')); return; }
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.width, img.height); // centre crop to a square
      const canvas = document.createElement('canvas');
      canvas.width = size; canvas.height = size;
      canvas.getContext('2d').drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('This file could not be read as an image')); };
    img.src = url;
  });
}
