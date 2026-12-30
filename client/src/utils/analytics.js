// Google Analytics is loaded only once the visitor has accepted cookies.
// Until then, window.gtag (public/index.html) only queues calls in the page.
export const CONSENT_COOKIE = "TeachingPlatformCookieConsent";
const SCRIPT_ID = "ga-script";

export function hasConsent() {
  return document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === `${CONSENT_COOKIE}=true`);
}

export function loadAnalytics() {
  if (document.getElementById(SCRIPT_ID)) return;
  const script = document.createElement("script");
  script.id = SCRIPT_ID;
  script.async = true;
  script.src = "https://www.googletagmanager.com/gtag/js?id=G-26CD5MYZMD";
  document.head.appendChild(script);
}
