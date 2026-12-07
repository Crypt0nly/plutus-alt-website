// The ways into sign-up the site counts: Ocur's own (app.ocur.ai/?auth=sign-up,
// with or without a plan) and oWorlds' on its own domain
// (oworlds.ai/?auth=sign-up, which opens the form straight away). Kept in
// one place so the analytics (src/prism/chrome.js) and the X Ads conversion
// (xads.js) agree.
export const SIGNUP_PREFIXES = ['https://app.ocur.ai/?auth=sign-up', 'https://oworlds.ai/?auth=sign-up'];

// Links into the products. They carry the visit's campaign tags
// (attribution.js) and X click id (xads.js), so a sign-up keeps the campaign
// that brought it.
export const APP_LINKS = 'a[href^="https://app.ocur.ai"], a[href^="https://oworlds.ai"]';

export const SIGNUP_LINKS = SIGNUP_PREFIXES.map((prefix) => `a[href^="${prefix}"]`).join(', ');

export function isSignupHref(href) {
  return SIGNUP_PREFIXES.some((prefix) => String(href || '').startsWith(prefix));
}
