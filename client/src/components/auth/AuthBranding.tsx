import teamPhoto from "@/assets/auth-team.jpg";

/*
 * Left side of the sign-in screens (large screens only): the team photo, full bleed,
 * with one big headline. Nothing else, on purpose.
 * Photo: Unsplash (free to use under the Unsplash License), stored in src/assets.
 */
const AuthBranding = () => (
  <section className="relative hidden h-screen overflow-hidden bg-[#071a29] lg:sticky lg:top-0 lg:block">
    <img
      src={teamPhoto}
      alt=""
      aria-hidden="true"
      decoding="async"
      className="absolute inset-0 h-full w-full object-cover object-[62%_center]"
    />
    {/* Darker at the bottom-left so the headline reads clearly */}
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-[#03101a]/90 via-[#03101a]/30 to-transparent" />
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-[#03101a]/50 to-transparent" />

    <div className="relative z-10 flex h-full items-end p-10 xl:p-14">
      <h1 className="max-w-2xl text-5xl leading-[1.02] font-semibold tracking-tight text-white xl:text-7xl [@media(max-height:620px)]:text-[2.75rem]">
        Our people are our <span className="text-sky-300">greatest asset.</span>
      </h1>
    </div>
  </section>
);

export default AuthBranding;
