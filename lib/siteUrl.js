/**
 * Public base URL of the site, used for <link rel="canonical"> and og:url.
 * Set NEXT_PUBLIC_SITE_URL in the deployment environment; falls back to the
 * local dev server. Trailing slashes are stripped so paths can be appended.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");
