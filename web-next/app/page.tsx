export default function HomePage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        background:
          'radial-gradient(circle at top, #1e293b 0, #020617 55%, #000 100%)',
        color: '#f9fafb',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3rem 1.5rem',
        fontFamily:
          'system-ui, -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif',
      }}
    >
      <div
        style={{
          maxWidth: 720,
          width: '100%',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            padding: '0.25rem 0.8rem',
            borderRadius: 999,
            border: '1px solid rgba(148,163,184,0.4)',
            background: 'rgba(15,23,42,0.7)',
            fontSize: 12,
            marginBottom: '1.25rem',
          }}
        >
          <span
            style={{
              display: 'inline-block',
              width: 8,
              height: 8,
              borderRadius: '999px',
              background:
                'radial-gradient(circle at 30% 30%, #22c55e, #16a34a)',
            }}
          />
          <span>Next.js frontend (experimental)</span>
        </div>

        <h1
          style={{
            fontSize: 'clamp(2.4rem, 4vw, 3rem)',
            lineHeight: 1.1,
            fontWeight: 800,
            marginBottom: '0.75rem',
          }}
        >
          KLIQ
          <span
            style={{
              background:
                'linear-gradient(135deg, #06b6d4, #3b82f6, #a855f7)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            365
          </span>{' '}
          for Next.js
        </h1>

        <p
          style={{
            fontSize: 14,
            color: '#cbd5f5',
            marginBottom: '1.5rem',
          }}
        >
          This is the new Next.js frontend for KLIQ365. The existing Vite app
          continues to run as the primary experience while we gradually migrate
          pages, components, and routing to Next.js.
        </p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '0.75rem',
            justifyContent: 'center',
          }}
        >
          <a
            href="/"
            style={{
              padding: '0.75rem 1.3rem',
              borderRadius: 999,
              fontWeight: 600,
              fontSize: 14,
              background:
                'linear-gradient(135deg, #6366f1, #8b5cf6, #ec4899)',
              color: '#f9fafb',
              textDecoration: 'none',
              boxShadow: '0 18px 45px rgba(15,23,42,0.6)',
            }}
          >
            Open main KLIQ365 app
          </a>
          <a
            href="https://github.com/studio155thllc/kliq365.com"
            target="_blank"
            rel="noreferrer"
            style={{
              padding: '0.75rem 1.3rem',
              borderRadius: 999,
              fontWeight: 500,
              fontSize: 14,
              border: '1px solid rgba(148,163,184,0.5)',
              color: '#e5e7eb',
              textDecoration: 'none',
              background: 'rgba(15,23,42,0.8)',
            }}
          >
            View repository
          </a>
        </div>
      </div>
    </main>
  );
}

