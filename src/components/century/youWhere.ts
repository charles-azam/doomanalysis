/** Whether this page was opened from somewhere else than this site: a life in its address then came from somebody. */
export const fromOutside = (): boolean => document.referrer === '' || new URL(document.referrer).origin !== window.location.origin
