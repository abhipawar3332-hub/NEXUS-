'use client';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div style={{ padding: 40, fontFamily: 'sans-serif', background: '#0b0d12', color: '#fff', minHeight: '100vh' }}>
      <h2>Application Error</h2>
      <p style={{ color: '#9b9da8' }}>{error?.message || 'An unexpected error occurred.'}</p>
      <button
        onClick={() => reset()}
        style={{ marginTop: 16, background: '#c3f36b', color: '#111', border: 'none', padding: '10px 20px', borderRadius: 6, fontWeight: 'bold', cursor: 'pointer' }}
      >
        Try again
      </button>
    </div>
  );
}
