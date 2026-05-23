const bookmarkletSource = (origin: string): string =>
  `(()=>{const q=window.getSelection&&String(window.getSelection()).trim();const fallback=document.title||location.href;const target=${JSON.stringify(origin)}+'?q='+encodeURIComponent(q||fallback);window.open(target,'_blank');})()`;

export const buildBookmarklet = (origin: string): string =>
  `javascript:${encodeURIComponent(bookmarkletSource(origin))}`;

// The raw `javascript:` href, suitable for pasting into a bookmark's URL
// field when the browser blocks drag-from-link (Firefox, Safari, most
// pages served with strict CSP).
export const buildBookmarkletPlain = (origin: string): string =>
  `javascript:${bookmarkletSource(origin)}`;
