import teamPhoto from "@/assets/auth-team.jpg";
import BrandMark from "@/components/common/BrandMark";

/*
 * Left side of the sign-in screens (large screens only): the team photo, full bleed,
 * one big centred headline and a slim footer. Nothing else, on purpose.
 * Photo: Unsplash (free to use under the Unsplash License), stored in src/assets.
 */
const year = new Date().getFullYear();

const AuthBranding = () => (
  <section className="relative hidden h-screen overflow-hidden bg-[#071a29] lg:sticky lg:top-0 lg:block">
    <img
      src={teamPhoto}
      alt=""
      aria-hidden="true"
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover object-[62%_center]"
    />
    {/* Even tint, a dark pool behind the headline and a darker base for the footer */}
    <div aria-hidden="true" className="absolute inset-0 bg-[#03101a]/50" />
    <div
      aria-hidden="true"
      className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(3,16,26,0.7)_0%,rgba(3,16,26,0.3)_50%,transparent_78%)]"
    />
    <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-[#03101a]/90 to-transparent" />

    <div className="relative z-10 flex h-full flex-col">
      <div className="flex flex-1 items-center justify-center px-10 text-center">
        <div className="flex max-w-2xl flex-col items-center text-white">
          {/* Eyebrow */}
          {/* VAAD badge */}
          <span className="inline-flex items-center gap-2.5 rounded-full border border-white/20 bg-white/10 py-1 pr-4 pl-1 shadow-lg shadow-black/20 backdrop-blur-md">
            <BrandMark className="h-7 w-7 rounded-full" />
            <span className="text-sm font-bold tracking-wide text-white">VAAD HR</span>
            <span aria-hidden="true" className="h-3.5 w-px bg-white/30" />
            <span className="text-[11px] font-semibold tracking-[0.2em] text-sky-200 uppercase">People first</span>
          </span>

          <h1 className="mt-6 text-5xl leading-[1.05] font-bold tracking-tight [text-shadow:0_4px_30px_rgba(0,0,0,0.5)] xl:text-7xl [@media(max-height:620px)]:mt-4 [@media(max-height:620px)]:text-4xl">
            Our people are our
            <br />
            <span className="relative inline-block text-sky-300">
              greatest asset.
              {/* Hand-drawn style underline */}
              <svg
                aria-hidden="true"
                viewBox="0 0 300 12"
                preserveAspectRatio="none"
                className="absolute -bottom-2 left-0 h-3 w-full text-sky-300/80"
              >
                <path d="M2 9 C 60 2, 140 2, 298 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>
          </h1>

          {/* Small supporting text */}
          <p className="mt-7 max-w-md text-sm leading-relaxed text-white/75 xl:text-base [@media(max-height:620px)]:mt-4">
            One secure workspace for employee records, leave, payroll, documents and onboarding —
            built to help HR teams take care of their people.
          </p>
        </div>
      </div>

      <footer className="mx-10 flex items-center justify-between gap-6 border-t border-white/15 py-5 text-xs text-white/70 xl:mx-14">
        <span>© {year} VAAD HR. All rights reserved.</span>
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-300" />
          People · Leave · Payroll · Onboarding
        </span>
      </footer>
    </div>
  </section>
);

export default AuthBranding;
