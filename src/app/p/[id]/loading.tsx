export default function PublicProposalLoading() {
  return (
    <div className="min-h-dvh bg-slate-50/70 pb-28 sm:pb-16">
      <header className="sticky top-0 z-30 border-b bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="space-y-1.5">
            <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
            <div className="h-3 w-24 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="flex items-center gap-2">
            <div className="h-9 w-24 animate-pulse rounded-md bg-slate-100" />
            <div className="hidden h-9 w-32 animate-pulse rounded-md bg-slate-200 sm:block" />
          </div>
        </div>
      </header>

      <main className="mx-auto mt-6 max-w-4xl px-4 sm:mt-10 sm:px-6">
        <div className="overflow-hidden rounded-2xl border bg-white shadow-sm">
          <div className="border-b px-6 py-6 sm:px-12">
            <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
            <div className="mt-2 h-3 w-28 animate-pulse rounded bg-slate-100" />
          </div>
          <div className="space-y-4 px-5 py-8 sm:px-12 sm:py-12">
            <div className="h-1.5 w-12 rounded-full bg-slate-200" />
            <div className="h-7 w-3/4 animate-pulse rounded bg-slate-200" />
            {[95, 88, 92, 68, 90, 82, 56].map((w, i) => (
              <div
                key={i}
                className="h-3.5 animate-pulse rounded bg-slate-100"
                style={{ width: `${w}%` }}
              />
            ))}
          </div>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 px-4 py-3 sm:hidden">
        <div className="h-12 w-full animate-pulse rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}
