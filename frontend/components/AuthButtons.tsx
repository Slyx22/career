"use client";

import { useAuth, useClerk } from "@clerk/nextjs";

type Kind = "signIn" | "signUp";

// Clerk's own full-page sign-in, used when the pop-up can't open.
const PAGE_URL: Record<Kind, string> = {
  signIn: process.env.NEXT_PUBLIC_CLERK_SIGN_IN_URL || "https://accounts.srmaps.co.za/sign-in",
  signUp: process.env.NEXT_PUBLIC_CLERK_SIGN_UP_URL || "https://accounts.srmaps.co.za/sign-up",
};
const RETRY_KEY = "sirius:auth-retry";

/**
 * Sign in / create account buttons that always do something.
 *
 * Clerk's own buttons can fail silently:
 *  - In single-session mode, if the browser already holds a session that the
 *    page didn't pick up, Clerk's production build ignores the click.
 *  - If Clerk's script is slow or blocked, the button does nothing.
 * So: already signed in -> go straight on; pop-up didn't appear -> use
 * Clerk's full sign-in page instead.
 */
function useAuthAction(kind: Kind, redirect: string) {
  const clerk = useClerk();
  const { isSignedIn } = useAuth();

  return async () => {
    const target = new URL(redirect, window.location.origin).toString();

    if (isSignedIn) {
      // Signed in already. Reload the destination so the server sees it.
      // If we just tried that and still landed here, the session is stale:
      // sign out and start fresh.
      const last = Number(sessionStorage.getItem(RETRY_KEY) || 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(RETRY_KEY, String(Date.now()));
        window.location.assign(target);
        return;
      }
      sessionStorage.removeItem(RETRY_KEY);
      await clerk.signOut().catch(() => {});
    }

    const fullPage = () =>
      window.location.assign(`${PAGE_URL[kind]}?redirect_url=${encodeURIComponent(target)}`);

    if (!clerk.loaded) {
      fullPage();
      return;
    }
    try {
      if (kind === "signIn") clerk.openSignIn({ forceRedirectUrl: redirect, signUpForceRedirectUrl: redirect });
      else clerk.openSignUp({ forceRedirectUrl: redirect, signInForceRedirectUrl: redirect });
    } catch {
      fullPage();
      return;
    }
    // Give the pop-up a moment; if it never showed, go to the full page.
    window.setTimeout(() => {
      if (!document.querySelector(".cl-modalBackdrop, .cl-modalContent")) fullPage();
    }, 1500);
  };
}

export function SignInAction({
  redirect,
  className,
  children = "Sign in",
}: {
  redirect: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const go = useAuthAction("signIn", redirect);
  return (
    <button type="button" className={className} onClick={go}>
      {children}
    </button>
  );
}

export function SignUpAction({
  redirect,
  className,
  children = "Create a free account",
}: {
  redirect: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const go = useAuthAction("signUp", redirect);
  return (
    <button type="button" className={className} onClick={go}>
      {children}
    </button>
  );
}
