'use client';

// Last-resort boundary (errors in the root layout). Must render its own <html>/<body>.
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: 'system-ui, sans-serif', display: 'grid', placeItems: 'center', minHeight: '100vh', margin: 0, textAlign: 'center', padding: 24 }}>
        <div>
          <h1>Something went wrong</h1>
          <p style={{ color: '#6b7194' }}>Please reload the app.</p>
          <button onClick={reset} style={{ padding: '12px 24px', borderRadius: 12, border: 0, background: '#5b4cf0', color: '#fff', fontWeight: 600 }}>Reload</button>
        </div>
      </body>
    </html>
  );
}
