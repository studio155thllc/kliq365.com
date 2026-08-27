import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEOEnhanced from '../components/SEOEnhanced';

// Use mascot PNG as still fallback; hero plays the dragon video once (no loop).
const LOGO_URL = '/kliq365_logo.png';
const MASCOT_LOGO = '/kliq365_mascot.png';
const MASCOT_VIDEO = '/mascot/dragon-hero.mp4';
const MASCOT_VIDEO_POSTER = '/mascot/dragon-hero-poster.jpg';

/** Marketing landing for kliq365.com. New visitors use Log In / Get Started → auth; CTAs must not skip Register/Login. */
export default function Showcase() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.target) {
            try {
              entry.target.style.opacity = '1';
              entry.target.style.transform = 'translateY(0)';
            } catch (_) {}
          }
        });
      },
      { threshold: 0.1 }
    );

    const els = document.querySelectorAll('.showcase-shell .fade-in');
    els.forEach((el) => observer.observe(el));

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div className="showcase-shell">
      <SEOEnhanced
        title="All-in-One Social Media Platform for Creators and Communities | KLIQ365"
        description="KLIQ365 is an all-in-one social media platform for creators, communities, live streaming, short-form video, messaging, marketplace, gaming, and monetization."
        keywords="all-in-one social media platform, creator social network, social media platform for creators, live streaming social platform, short-form video platform, social marketplace, creator monetization tools, online community platform, new social media platform"
        breadcrumbItems={[
          { name: 'Home', path: '/' },
          { name: 'Features', path: '/showcase' },
        ]}
        schemaObjects={[
          {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'KLIQ365',
            applicationCategory: 'SocialNetworkingApplication',
            operatingSystem: 'Web, iOS, Android',
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            description:
              'KLIQ365 is an all-in-one social media platform for creators, communities, live streaming, messaging, marketplace, gaming, and monetization.',
          },
          {
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'What is KLIQ365?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'KLIQ365 is an all-in-one social media platform for creators, communities, brands, and modern online engagement.',
                },
              },
              {
                '@type': 'Question',
                name: 'Which features are included?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'KLIQ365 includes short-form video, live streaming, messaging, marketplace, gaming, and creator profile tools — with more shipping over time.',
                },
              },
            ],
          },
        ]}
      />

      <style
        dangerouslySetInnerHTML={{
          __html: `
        :root { --kliq-blue: #4f7cff; --kliq-purple: #8b5cf6; --kliq-cyan: #67e8f9; --kliq-mint: #6ee7b7; --kliq-bg: #0a0a0f; --kliq-card: rgba(20,20,31,0.8); --kliq-border: rgba(255,255,255,0.1); }
        * { box-sizing: border-box; }
        @keyframes float { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-15px); } }
        @keyframes bounce { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-8px) scale(1.02); } }
        @keyframes wiggle { 0%,100% { transform: rotate(-3deg); } 50% { transform: rotate(3deg); } }
        @keyframes gradient-shift { 0% { background-position: 0% 50%; } 50% { background-position: 100% 50%; } 100% { background-position: 0% 50%; } }
        @keyframes spin-slow { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes dragon-move { 0%, 100% { transform: translateX(0) translateY(0) rotate(0deg); } 25% { transform: translateX(5px) translateY(-3px) rotate(2deg); } 50% { transform: translateX(0) translateY(-5px) rotate(0deg); } 75% { transform: translateX(-5px) translateY(-3px) rotate(-2deg); } }
        .animate-float { animation: float 4s ease-in-out infinite; }
        .animate-bounce { animation: bounce 2s ease-in-out infinite; }
        .animate-wiggle { animation: wiggle 3s ease-in-out 1 both; }
        .animate-spin-slow { animation: spin-slow 8s linear infinite; }
        .animate-dragon-move { animation: dragon-move 4s ease-in-out 1 both; }
        .showcase-nav-link { color: #cbd5e1; text-decoration: none; font-weight: 500; transition: color 0.3s; }
        .showcase-nav-link:hover { color: #fff; }
        .showcase-btn { border-radius: 12px; cursor: pointer; text-decoration: none; display: inline-block; border: none; }
        .showcase-btn-secondary { padding: 0.75rem 1.5rem; font-weight: 600; background: transparent; border: 1px solid rgba(255,255,255,0.1); color: #fff; transition: background 0.3s; }
        .showcase-btn-secondary:hover { background: rgba(255,255,255,0.05); }
        .showcase-btn-primary { padding: 0.75rem 1.5rem; font-weight: 700; background: linear-gradient(135deg, #6ee7b7, #67e8f9); color: #0a0a0f; transition: all 0.3s; }
        .showcase-btn-primary:hover { transform: scale(1.05); box-shadow: 0 10px 30px rgba(110,231,183,0.4); }
        .showcase-cta-btn { padding: 1rem 2.5rem; font-size: 1.1rem; border-radius: 16px; font-weight: 600; color: #fff; text-decoration: none; display: inline-block; min-height: 44px; line-height: 1.25; box-sizing: border-box; border: none; }
        .showcase-cta-btn-blue { background: linear-gradient(135deg, #4f7cff, #8b5cf6); }
        .showcase-cta-btn-mint { background: linear-gradient(135deg, #6ee7b7, #67e8f9); color: #0a0a0f; font-weight: 700; }
        .showcase-footer-link { color: #9ca3af; text-decoration: none; font-size: 0.875rem; transition: color 0.3s; }
        .showcase-footer-link:hover { color: #67e8f9; }
        .showcase-shell { font-family: Outfit, sans-serif; background: #0a0a0f; color: #fff; min-height: 100vh; position: fixed; inset: 0; overflow: auto; z-index: 9999; }
        /* Initial state in CSS (not after paint in JS) avoids visible→hidden flash and CLS */
        .showcase-shell .fade-in { opacity: 0; transform: translateY(30px); transition: opacity 0.6s ease-out, transform 0.6s ease-out; }
        @media (prefers-reduced-motion: reduce) {
          .showcase-shell .fade-in { opacity: 1; transform: none; transition: none; }
        }
        .showcase-bg { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
        .showcase-bg-bubble-blue { position: absolute; top: -20%; left: 20%; width: 600px; height: 600px; background: rgba(79,124,255,0.12); border-radius: 50%; filter: blur(120px); }
        .showcase-bg-bubble-purple { position: absolute; bottom: -10%; right: 20%; width: 500px; height: 500px; background: rgba(139,92,246,0.1); border-radius: 50%; filter: blur(120px); }
        .showcase-header { position: fixed; top: 0; left: 0; right: 0; z-index: 100; background: rgba(10,10,15,0.85); backdrop-filter: blur(20px); border-bottom: 1px solid rgba(255,255,255,0.1); padding: 0.75rem 2rem; }
        .showcase-header-row { display: flex; align-items: center; justify-content: space-between; }
        .showcase-brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
        .showcase-brand-logo { width: 52px; height: 52px; border-radius: 50%; object-fit: cover; box-shadow: 0 8px 24px rgba(79,124,255,0.3); transition: transform 0.3s; }
        .showcase-brand-logo:hover { transform: scale(1.08); }
        .showcase-brand-wordmark { font-size: 1.6rem; font-weight: 800; }
        .showcase-brand-kl { color: #4f7cff; }
        .showcase-brand-iq { color: #8b5cf6; }
        .showcase-brand-365 { background: linear-gradient(135deg, #67e8f9, #6ee7b7); -webkit-background-clip: text; -webkit-text-fill-color: transparent; }
        .showcase-hero { position: relative; z-index: 1; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 8rem 2rem 4rem; text-align: center; }
        .showcase-section { position: relative; z-index: 1; padding: 6rem 2rem; }
        .showcase-section-title { text-align: center; font-size: 2.5rem; font-weight: 800; margin-bottom: 1rem; }
        .showcase-section-subtitle { text-align: center; color: #cbd5e1; font-size: 1.1rem; max-width: 600px; margin: 0 auto 4rem; }
        .showcase-footer { position: relative; z-index: 1; padding: 3rem 2rem; border-top: 1px solid rgba(255,255,255,0.1); }
        .showcase-footer-inner { max-width: 1200px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 1.5rem; }
        .showcase-footer-links { display: flex; gap: 2rem; justify-content: center; flex-wrap: wrap; }
        @media (max-width: 768px) {
          .showcase-nav, .showcase-header-actions { display: none !important; }
          .showcase-hero-mascot { width: min(72vw, 280px) !important; height: auto !important; }
          .showcase-phone { width: 320px !important; height: 693px !important; border-radius: 40px !important; }
        }
      `,
        }}
      />

      {/* Background Effects */}
      <div className="showcase-bg">
        <div className="showcase-bg-bubble-blue" />
        <div className="showcase-bg-bubble-purple" />
      </div>

      {/* Header */}
      <header className="showcase-header">
        <div className="showcase-header-row">
          <Link to="/" className="showcase-brand">
            <img
              src={LOGO_URL}
              alt="KLIQ365"
              width={52}
              height={52}
              decoding="async"
              className="showcase-brand-logo"
            />
            <div className="showcase-brand-wordmark">
              <span className="showcase-brand-kl">KL</span>
              <span className="showcase-brand-iq">IQ</span>
              <span className="showcase-brand-365">365</span>
            </div>
          </Link>
          <nav className="showcase-nav" style={{ display: 'flex', gap: '2rem' }}>
            <a href="#features" className="showcase-nav-link">
              Features
            </a>
            <a href="#comparison" className="showcase-nav-link">
              Compare
            </a>
            <a href="#download" className="showcase-nav-link">
              Download
            </a>
            <Link to="/blog" className="showcase-nav-link">
              Blog
            </Link>
          </nav>
          <div className="showcase-header-actions" style={{ display: 'flex', gap: '1rem' }}>
            <Link to="/login" className="showcase-btn showcase-btn-secondary">
              Log In
            </Link>
            <Link to="/register" className="showcase-btn showcase-btn-primary">
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="showcase-hero">
        <video
          src={MASCOT_VIDEO}
          poster={MASCOT_VIDEO_POSTER}
          aria-label="KLIQ365 — dragon mascot as the letter I in KLIQ, with 365"
          width={360}
          height={360}
          autoPlay
          muted
          playsInline
          preload="auto"
          className="showcase-hero-mascot"
          style={{
            width: 'min(72vw, 360px)',
            height: 'auto',
            aspectRatio: '1 / 1',
            marginBottom: '1.5rem',
            filter: 'drop-shadow(0 20px 40px rgba(110,231,183,0.3))',
            objectFit: 'contain',
            borderRadius: '50%',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 45%, #1a1730 0%, #0b0a17 70%)',
            border: '2px solid rgba(110,231,183,0.35)',
            boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
          }}
        />
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            padding: '10px 20px',
            background: 'linear-gradient(135deg, rgba(79,124,255,0.15), rgba(139,92,246,0.15))',
            border: '1px solid rgba(79,124,255,0.3)',
            borderRadius: '100px',
            fontSize: '0.9rem',
            color: '#67e8f9',
            marginBottom: '1.5rem',
          }}
        >
          🐉 Meet Your New Social Home
        </div>
        <h1
          style={{
            fontSize: 'clamp(2.8rem, 7vw, 5rem)',
            fontWeight: 900,
            lineHeight: 1.1,
            marginBottom: '1.5rem',
            background: 'linear-gradient(135deg, #4f7cff, #8b5cf6, #67e8f9, #6ee7b7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundSize: '300% 300%',
            animation: 'gradient-shift 6s ease infinite',
          }}
        >
          The All-in-One Social Media Platform for Creators and Communities
        </h1>
        <p
          style={{
            fontSize: '1.2rem',
            color: '#cbd5e1',
            maxWidth: '600px',
            margin: '0 auto 2.5rem',
            lineHeight: 1.7,
          }}
        >
          KLIQ365 brings short-form video, live streaming, messaging, marketplace, gaming, and creator tools
          together in one social network. Built for creators, communities, and brands — shipping what works today,
          growing the rest with you.
        </p>
        <p style={{ color: '#cbd5e1', maxWidth: '680px', margin: '0 auto 1.25rem', lineHeight: 1.7 }}>
          Your KLIQ365 profile is your social home: one place for posts, videos, live streams, marketplace content,
          communities, and creator growth tools.
        </p>
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          <Link
            to="/register"
            style={{
              padding: '1rem 2.5rem',
              fontSize: '1.1rem',
              borderRadius: '16px',
              fontWeight: 600,
              background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
              color: 'white',
              border: 'none',
              cursor: 'pointer',
              transition: 'all 0.3s',
              textDecoration: 'none',
              display: 'inline-block',
              minHeight: '44px',
              lineHeight: '1.25',
              boxSizing: 'border-box',
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'scale(1.05)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(79,124,255,0.4)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'scale(1)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            Create Your Free Profile
          </Link>
        </div>

        {/* Stats */}
        <div
          style={{
            display: 'flex',
            gap: '2rem',
            justifyContent: 'center',
            marginTop: '4rem',
            flexWrap: 'wrap',
          }}
        >
          {[
            { value: 'Unified', label: 'Social Experience' },
            { value: 'Creator', label: 'Growth Focus' },
            { value: 'Community', label: 'First Platform' },
            { value: 'Launch', label: 'Ready Architecture' },
          ].map((stat, i) => (
            <div
              key={i}
              className="fade-in"
              style={{
                textAlign: 'center',
                padding: '1.5rem',
                background: 'rgba(20,20,31,0.8)',
                backdropFilter: 'blur(10px)',
                borderRadius: '20px',
                border: '1px solid rgba(255,255,255,0.1)',
                minWidth: '130px',
              }}
            >
              <div
                style={{
                  fontSize: '2rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #4f7cff, #6ee7b7)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {stat.value}
              </div>
              <div style={{ color: '#6b7280', fontSize: '0.85rem', marginTop: '4px' }}>
                {stat.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Phone Showcase removed */}
      <section className="showcase-section">
        <h2 className="showcase-section-title">
          Experience KLIQ365
        </h2>
        <p className="showcase-section-subtitle">
          Seamlessly synced across all your devices.
        </p>
      </section>

      {/* Mascot Section */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '4rem 2rem',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2rem',
          }}
        >
          <img
            src={MASCOT_LOGO}
            alt="KLIQ365 mascot — friendly dragon character"
            width={240}
            height={240}
            loading="lazy"
            decoding="async"
            className="animate-wiggle animate-dragon-move"
            style={{
              width: '240px',
              height: '240px',
              objectFit: 'cover',
              filter: 'drop-shadow(0 30px 60px rgba(110,231,183,0.3))',
              borderRadius: '50%',
            }}
          />
          <div style={{ maxWidth: '500px' }}>
            <h3
              style={{
                fontSize: '1.8rem',
                fontWeight: 700,
                marginBottom: '0.75rem',
                color: '#6ee7b7',
              }}
            >
              Meet Our Friendly Dragon! 🐉
            </h3>
            <p style={{ color: '#cbd5e1', lineHeight: 1.7 }}>
              Our adorable mascot represents the spirit of KLIQ365 - friendly, playful, and always
              ready to help you connect. Join the growing KLIQ365 community.
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        className="showcase-section"
      >
        <h2 className="showcase-section-title">
          Everything You Need
        </h2>
        <p className="showcase-section-subtitle">
          One platform, infinite possibilities.
        </p>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '2rem',
            maxWidth: '1200px',
            margin: '0 auto',
          }}
        >
          {[
            {
              icon: '📹',
              gradient: 'linear-gradient(135deg, #ef4444, #ec4899)',
              title: 'Live Streaming',
              desc: 'Go live and share with your audience. Multi-guest rooms and gifts are expanding.',
            },
            {
              icon: '🎬',
              gradient: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
              title: 'Immersive Reels',
              desc: 'Post and watch short-form video clips in Reels.',
            },
            {
              icon: '💬',
              gradient: 'linear-gradient(135deg, #67e8f9, #4f7cff)',
              title: 'Messaging',
              desc: 'Private DMs that sync across your devices, plus video calls.',
            },
            {
              icon: '🛍️',
              gradient: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
              title: 'Marketplace',
              desc: 'Browse and list products — payments deepen as we grow.',
            },
            {
              icon: '🎮',
              gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)',
              title: 'Gaming Hub',
              desc: 'Play chess and more with friends on the platform.',
            },
            {
              icon: '📊',
              gradient: 'linear-gradient(135deg, #8b5cf6, #6ee7b7)',
              title: 'Creator Tools',
              desc: 'Profile, analytics surfaces, and studio tools for growing your presence.',
            },
          ].map((feature, i) => (
            <div
              key={i}
              className="fade-in"
              style={{
                background: 'rgba(20,20,31,0.8)',
                backdropFilter: 'blur(20px)',
                border: '1px solid rgba(255,255,255,0.1)',
                borderRadius: '24px',
                padding: '2rem',
                transition: 'all 0.3s',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-8px)';
                e.currentTarget.style.boxShadow = '0 20px 40px rgba(0,0,0,0.3)';
                e.currentTarget.style.borderColor = 'rgba(79,124,255,0.3)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
                e.currentTarget.style.borderColor = 'rgba(255,255,255,0.1)';
              }}
            >
              <div
                style={{
                  width: '56px',
                  height: '56px',
                  borderRadius: '16px',
                  background: feature.gradient,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '1.5rem',
                  fontSize: '28px',
                }}
              >
                {feature.icon}
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.75rem' }}>
                {feature.title}
              </h3>
              <p style={{ color: '#cbd5e1', lineHeight: 1.6 }}>{feature.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="showcase-section" id="why-kliq365">
        <h2 className="showcase-section-title">Why KLIQ365</h2>
        <p className="showcase-section-subtitle">
          A professional all-in-one social media platform designed to help creators, communities, and brands grow with
          clarity and consistency.
        </p>
        <div style={{ maxWidth: '1100px', margin: '0 auto', display: 'grid', gap: '1rem', gridTemplateColumns: 'repeat(auto-fit,minmax(230px,1fr))' }}>
          {[
            ['Built for creators', 'Plan, publish, engage, and scale with creator-focused workflows.'],
            ['Built for communities', 'Strengthen community culture with content, chat, and live interaction.'],
            ['Built for brands', 'Use a social marketplace and structured discovery to support campaign goals.'],
            ['Features at a glance', 'Short-form video, live streaming, messaging, gaming, marketplace, and monetization.'],
          ].map((item) => (
            <article key={item[0]} className="fade-in" style={{ background: 'rgba(20,20,31,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '20px', padding: '1.25rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 700 }}>{item[0]}</h3>
              <p style={{ color: '#cbd5e1', marginTop: '0.65rem', lineHeight: 1.7 }}>{item[1]}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Comparison - compact */}
      <section
        id="comparison"
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '6rem 2rem',
          textAlign: 'center',
        }}
      >
        <h2 style={{ fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>
          Why KLIQ365 Wins
        </h2>
        <p
          style={{
            color: '#cbd5e1',
            fontSize: '1.1rem',
            maxWidth: '600px',
            margin: '0 auto 4rem',
          }}
        >
          The best features from every platform, made better.
        </p>
        <p style={{ color: '#cbd5e1', maxWidth: '780px', margin: '0 auto 2rem', lineHeight: 1.7 }}>
          Inspired by the most popular social experiences, KLIQ365 brings multiple creator and community tools into one
          unified platform.
        </p>
        <div
          className="fade-in"
          style={{
            maxWidth: '1000px',
            margin: '0 auto',
            background: 'rgba(20,20,31,0.8)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '24px',
            overflowX: 'auto',
            overflowY: 'hidden',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr repeat(6, 1fr)',
              minWidth: '760px',
              alignItems: 'center',
              padding: '1rem 1.5rem',
              borderBottom: '1px solid rgba(255,255,255,0.1)',
              background: 'linear-gradient(135deg, rgba(79,124,255,0.1), rgba(139,92,246,0.1))',
              fontWeight: 700,
              textAlign: 'center',
            }}
          >
            <div style={{ textAlign: 'left' }}>Features</div>
            <div
              style={{
                background: 'linear-gradient(135deg, rgba(79,124,255,0.2), rgba(139,92,246,0.2))',
                borderRadius: '8px',
                padding: '4px 12px',
                color: '#67e8f9',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <img
                src={LOGO_URL}
                style={{ width: '20px', height: '20px', borderRadius: '50%' }}
                alt="KLIQ365 logo icon"
              />
              KLIQ365
            </div>
            <div>Instagram</div>
            <div>TikTok</div>
            <div>Facebook</div>
            <div>Snapchat</div>
            <div>Bigo</div>
          </div>
          {[
            ['Live streaming', '✓', 'Limited', '✓', '✗', '✓', '✓'],
            ['Live gifts', '✓', 'Limited', '✓', 'Limited', '✗', '✓'],
            ['Short video', '✓', '✓', '✓', 'Limited', '✓', '✗'],
            ['Stories', '✓', '✓', '✗', '✓', '✓', '✗'],
            ['Marketplace', '✓', 'Limited', '✓', '✓', '✗', '✗'],
            ['Jobs Board', '✓', '✗', '✗', '✓', '✗', '✗'],
            ['Games', '✓', '✗', '✗', '✓', '✓', '✓'],
            ['AI Tools', '✓', 'Limited', 'Limited', 'Limited', '✓', '✗'],
            ['Creator CRM', '✓', '✗', '✗', 'Limited', '✗', '✗'],
          ].map((row, i) => (
            <div
              key={i}
              style={{
                display: 'grid',
                gridTemplateColumns: '2fr repeat(6, 1fr)',
                minWidth: '760px',
                alignItems: 'center',
                padding: '1rem 1.5rem',
                borderBottom: i < 8 ? '1px solid rgba(255,255,255,0.1)' : 'none',
                textAlign: 'center',
              }}
            >
              <div style={{ textAlign: 'left', fontWeight: 500 }}>{row[0]}</div>
              {row.slice(1).map((val, j) => (
                <div
                  key={j}
                  style={{
                    fontSize: val === '✓' || val === '✗' ? '1.25rem' : '0.75rem',
                    color:
                      val === '✓'
                        ? j === 0
                          ? '#6ee7b7'
                          : '#6ee7b7'
                        : val === '✗'
                          ? '#6b7280'
                          : '#f59e0b',
                  }}
                >
                  {val}
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="showcase-section" id="faq">
        <h2 className="showcase-section-title">Frequently Asked Questions</h2>
        <div style={{ maxWidth: '900px', margin: '0 auto', display: 'grid', gap: '1rem' }}>
          {[
            ['What is KLIQ365?', 'KLIQ365 is an all-in-one social media platform for creators, communities, and brands.'],
            ['Who should use KLIQ365?', 'Creators, community builders, and digital brands that want connected content, communication, and growth tools.'],
            ['Does KLIQ365 support creator monetization tools?', 'Yes. KLIQ365 includes creator monetization tools designed to support long-term growth.'],
          ].map((faq) => (
            <article key={faq[0]} className="fade-in" style={{ background: 'rgba(20,20,31,0.8)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '18px', padding: '1rem 1.25rem' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{faq[0]}</h3>
              <p style={{ color: '#cbd5e1', marginTop: '0.55rem', lineHeight: 1.7 }}>{faq[1]}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section
        id="download"
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '6rem 2rem',
          textAlign: 'center',
        }}
      >
        <div
          className="fade-in"
          style={{
            maxWidth: '800px',
            margin: '0 auto',
            background: 'linear-gradient(135deg, rgba(79,124,255,0.1), rgba(139,92,246,0.1))',
            border: '1px solid rgba(79,124,255,0.3)',
            borderRadius: '32px',
            padding: '4rem 2rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <img
            src={LOGO_URL}
            alt="KLIQ365 logo watermark"
            loading="lazy"
            decoding="async"
            style={{
              position: 'absolute',
              bottom: '-20px',
              right: '-20px',
              width: '150px',
              height: '150px',
              opacity: 0.2,
              borderRadius: '50%',
            }}
          />
          <h2
            style={{
              fontSize: '2.5rem',
              fontWeight: 800,
              marginBottom: '1rem',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Ready to Grow with KLIQ365?
          </h2>
          <p
            style={{
              color: '#cbd5e1',
              fontSize: '1.1rem',
              marginBottom: '2rem',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Join the growing KLIQ365 community. A new way to connect, create, and grow.
          </p>
          <div
            style={{
              display: 'flex',
              gap: '1rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
              position: 'relative',
              zIndex: 1,
            }}
          >
            <>
              <a href="#download" className="showcase-cta-btn showcase-cta-btn-blue">
                Download App
              </a>
              <Link to="/register" className="showcase-cta-btn showcase-cta-btn-mint">
                Get Started
              </Link>
              <Link to="/community-platform" className="showcase-cta-btn showcase-cta-btn-blue">
                Join the Community
              </Link>
            </>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="showcase-footer">
        <div className="showcase-footer-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src={LOGO_URL}
              alt="KLIQ365 social platform logo"
              loading="lazy"
              decoding="async"
              style={{ width: '48px', height: '48px', borderRadius: '50%' }}
            />
            <div style={{ fontSize: '1.6rem', fontWeight: 800 }}>
              <span style={{ color: '#4f7cff' }}>KL</span>
              <span style={{ color: '#8b5cf6' }}>IQ</span>
              <span
                style={{
                  background: 'linear-gradient(135deg, #67e8f9, #6ee7b7)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                }}
              >
                365
              </span>
            </div>
          </div>
          <p style={{ color: '#6b7280', fontSize: '0.9rem', textAlign: 'center' }}>
            © 2026 KLIQ365. All rights reserved.
          </p>
          <div className="showcase-footer-links">
            <Link to="/" className="showcase-footer-link">
              Home
            </Link>
            <Link to="/showcase" className="showcase-footer-link">
              Features
            </Link>
            <Link to="/instagram-alternative" className="showcase-footer-link">
              Compare
            </Link>
            <Link to="/blog" className="showcase-footer-link">
              Blog
            </Link>
            <Link to="/showcase#download" className="showcase-footer-link">
              Download
            </Link>
            <Link to="/privacy" className="showcase-footer-link">
              Privacy Policy
            </Link>
            <Link to="/terms" className="showcase-footer-link">
              Terms of Service
            </Link>
            <Link to="/community" className="showcase-footer-link">
              Community Guidelines
            </Link>
            <Link to="/help" className="showcase-footer-link">
              Contact
            </Link>
            <Link to="/careers" className="showcase-footer-link">
              Careers
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
