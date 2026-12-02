// Page changes made by code (after a CV check, "Why 72%?", "Back to your
// application", the first question...) go through the same crossfade as
// tapping a link. components/NavigationTransitions.tsx does the work; if
// it isn't on the page, these fall back to plain navigation.

export const NAVIGATE_EVENT = "sirius:navigate";

export type NavigateDetail = { href?: string; back?: boolean; replace?: boolean; handled?: boolean };

type Router = { push: (href: string) => void; replace: (href: string) => void; back: () => void };

export function smoothNavigate(router: Router, href: string, opts: { replace?: boolean } = {}) {
  const detail: NavigateDetail = { href, replace: opts.replace };
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail }));
  if (!detail.handled) {
    if (opts.replace) router.replace(href);
    else router.push(href);
  }
}

export function smoothBack(router: Router) {
  const detail: NavigateDetail = { back: true };
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail }));
  if (!detail.handled) router.back();
}
