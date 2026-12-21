import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen grid place-items-center p-6 text-center">
      <div className="max-w-sm">
        <div className="text-5xl mb-3">🧭</div>
        <h1 className="text-xl font-extrabold">Page not found</h1>
        <p className="text-sm text-[var(--muted)] mt-2">The page you're looking for doesn't exist.</p>
        <Link href="/" className="btn mt-5 block">Back to home</Link>
      </div>
    </div>
  );
}
