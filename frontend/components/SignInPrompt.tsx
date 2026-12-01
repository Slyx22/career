"use client";

import { SignInButton, SignUpButton } from "@clerk/nextjs";

/**
 * Shown on "My certificates" when signed out. Opens the same Sirius
 * sign-in card as the header's "Sign in" button, and comes back here.
 */
export function SignInPrompt({
  title = "Sign in to see your certificates",
  text = "Your certificates are saved to your free Sirius account.",
  redirect = "/dashboard",
}: { title?: string; text?: string; redirect?: string } = {}) {
  return (
    <div className="glass-sheet p-6 text-center sm:p-8">
      <p className="font-display text-lg font-semibold">{title}</p>
      <p className="mt-1 text-sm text-slate">{text}</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <SignInButton mode="modal" forceRedirectUrl={redirect} signUpForceRedirectUrl={redirect}>
          <button className="btn-primary">Sign in</button>
        </SignInButton>
        <SignUpButton mode="modal" forceRedirectUrl={redirect} signInForceRedirectUrl={redirect}>
          <button className="glass btn-glass">Create a free account</button>
        </SignUpButton>
      </div>
    </div>
  );
}
