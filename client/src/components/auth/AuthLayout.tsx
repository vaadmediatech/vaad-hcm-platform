import type { ReactNode } from "react";
import AuthBranding from "./AuthBranding";
import AuthLogo from "./AuthLogo";

/*
 * Sign-in screens: a photo panel on the left (large screens), the form on the right
 * with the logo above it. Fits one screen; on very short windows only the form side scrolls.
 */
const AuthLayout = ({ children }: { children: ReactNode }) => (
  <main className="grid min-h-screen bg-white lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    <AuthBranding />

    <section className="flex min-h-screen flex-col">
      <header className="px-6 pt-6 sm:px-10">
        <AuthLogo />
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8">
        <div className="w-full max-w-[24rem]">{children}</div>
      </div>

      <p className="px-6 pb-5 text-xs text-slate-400 sm:px-10">
        Trouble signing in? Contact HR or your administrator.
      </p>
    </section>
  </main>
);

export default AuthLayout;
