/* Placeholder shaped like the profile header and overview while the employee loads. */
const ProfileSkeleton = () => (
  <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading profile">
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <div className="h-24 bg-slate-200 sm:h-28" />
      <div className="px-5 pb-6 sm:px-8">
        <div className="relative z-10 -mt-12 h-24 w-24 rounded-full bg-slate-200 ring-4 ring-white" />
        <div className="mt-4 h-6 w-56 rounded bg-slate-200" />
        <div className="mt-2 h-4 w-72 rounded bg-slate-100" />
        <div className="mt-4 flex gap-2">
          <div className="h-8 w-48 rounded-lg bg-slate-100" />
          <div className="h-8 w-32 rounded-lg bg-slate-100" />
        </div>
      </div>
      <div className="grid grid-cols-2 border-t border-border-light lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex gap-3 px-5 py-4">
            <div className="h-9 w-9 rounded-lg bg-slate-100" />
            <div className="space-y-2">
              <div className="h-3 w-16 rounded bg-slate-100" />
              <div className="h-3.5 w-24 rounded bg-slate-200" />
            </div>
          </div>
        ))}
      </div>
    </div>
    <div className="h-11 border-b border-border" />
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="h-72 rounded-xl border border-border bg-surface" />
      <div className="h-72 rounded-xl border border-border bg-surface" />
    </div>
  </div>
);

export default ProfileSkeleton;
