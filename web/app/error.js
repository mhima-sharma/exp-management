'use client';

export default function RouteError({ error, reset }) {
  return (
    <div className="min-h-screen grid place-items-center p-6 text-center">
      <div className="max-w-sm">
        <div className="text-5xl mb-3">⚠️</div>
        <h1 className="text-xl font-extrabold">Something went wrong</h1>
        <p className="text-sm text-[var(--muted)] mt-2">This screen hit an unexpected problem. Your saved data is safe.</p>
        {error?.digest && <p className="text-xs text-[#a3a8c4] mt-2">Ref: {error.digest}</p>}
        <div className="flex gap-2 mt-5">
          <button onClick={reset} className="btn">Try again</button>
          <a href="/" className="w-full rounded-2xl bg-white border border-[var(--line)] py-3 font-semibold grid place-items-center">Go home</a>
        </div>
      </div>
    </div>
  );
}
