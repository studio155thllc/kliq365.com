import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import SEOEnhanced from '../components/SEOEnhanced';

// Use mascot SVG (always in public); PNG fallbacks if added later
const LOGO_URL = '/kliq365_logo.png';
const MASCOT_LOGO = '/kliq365_mascot.png';

/** @param {{ onEnter?: () => void }} props - onEnter: callback when user chooses to enter the app (Log In, Get Started, etc.) */
export default function Showcase({ onEnter }) {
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

    const els = document.querySelectorAll('.fade-in');
    els.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'all 0.6s ease-out';
      observer.observe(el);
    });

    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div
      style={{
        fontFamily: 'Outfit, sans-serif',
        background: '#0a0a0f',
        color: 'white',
        minHeight: '100vh',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'auto',
        zIndex: 9999,
      }}
    >
      <SEOEnhanced
        title="KLIQ365 - The #1 All-in-One Social Media Platform 2026"
        description="KLIQ365 combines like features of Instagram, TikTok, Facebook, Snapchat & Bigo Live. Post, go live, create reels, message friends, play games, shop marketplace & find jobs - all in one app."
        keywords="KLIQ365, social media platform, all-in-one social app, live streaming, short videos, reels, social networking, marketplace, gaming, jobs board, better than Instagram, TikTok alternative, Facebook alternative"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&display=swap"
        rel="stylesheet"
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
        .animate-wiggle { animation: wiggle 3s ease-in-out infinite; }
        .animate-spin-slow { animation: spin-slow 8s linear infinite; }
        .animate-dragon-move { animation: dragon-move 4s ease-in-out infinite; }
        @media (max-width: 768px) {
          .showcase-nav, .showcase-header-actions { display: none !important; }
          .showcase-hero-mascot { width: 160px !important; height: 160px !important; }
          .showcase-phone { width: 320px !important; height: 693px !important; border-radius: 40px !important; }
        }
      `,
        }}
      />

      {/* Background Effects */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: '-20%',
            left: '20%',
            width: '600px',
            height: '600px',
            background: 'rgba(79,124,255,0.12)',
            borderRadius: '50%',
            filter: 'blur(120px)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '-10%',
            right: '20%',
            width: '500px',
            height: '500px',
            background: 'rgba(139,92,246,0.1)',
            borderRadius: '50%',
            filter: 'blur(120px)',
          }}
        />
      </div>

      {/* Header */}
      <header
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 100,
          background: 'rgba(10,10,15,0.85)',
          backdropFilter: 'blur(20px)',
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          padding: '0.75rem 2rem',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          {onEnter ? (
            <button
              type="button"
              onClick={onEnter}
              style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none', background: 'none', border: 'none', cursor: 'pointer', font: 'inherit', color: 'inherit' }}
            >
              <img
              src={LOGO_URL}
              alt="KLIQ365"
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                objectFit: 'cover',
                boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
                transition: 'transform 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
              onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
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
          </button>
          ) : (
            <Link
              to="/"
              style={{ display: 'flex', alignItems: 'center', gap: '12px', textDecoration: 'none' }}
            >
              <img
                src={LOGO_URL}
                alt="KLIQ365"
                style={{
                  width: '52px',
                  height: '52px',
                  borderRadius: '50%',
                  objectFit: 'cover',
                  boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
                  transition: 'transform 0.3s',
                }}
                onMouseOver={(e) => (e.currentTarget.style.transform = 'scale(1.08)')}
                onMouseOut={(e) => (e.currentTarget.style.transform = 'scale(1)')}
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
            </Link>
          )}
          <nav className="showcase-nav" style={{ display: 'flex', gap: '2rem' }}>
            <a
              href="#features"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontWeight: 500,
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = 'white')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Features
            </a>
            <a
              href="#comparison"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontWeight: 500,
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = 'white')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Compare
            </a>
            <a
              href="#download"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontWeight: 500,
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = 'white')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Download
            </a>
          </nav>
          <div className="showcase-header-actions" style={{ display: 'flex', gap: '1rem' }}>
            <Link
              to="/login"
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '12px',
                fontWeight: 600,
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.1)',
                color: 'white',
                cursor: 'pointer',
                transition: 'background 0.3s',
                textDecoration: 'none',
                display: 'inline-block',
              }}
              onMouseOver={(e) => (e.currentTarget.style.background = 'rgba(255,255,255,0.05)')}
              onMouseOut={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              Log In
            </Link>
            <Link
              to="/register"
              style={{
                padding: '0.75rem 1.5rem',
                borderRadius: '12px',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
                color: '#0a0a0f',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s',
                textDecoration: 'none',
                display: 'inline-block',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'scale(1.05)';
                e.currentTarget.style.boxShadow = '0 10px 30px rgba(110,231,183,0.4)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'scale(1)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section
        style={{
          position: 'relative',
          zIndex: 1,
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '8rem 2rem 4rem',
          textAlign: 'center',
        }}
      >
        <img
          src={MASCOT_LOGO}
          alt="KLIQ365 Mascot"
          className="animate-bounce animate-dragon-move showcase-hero-mascot"
          style={{
            width: '220px',
            height: '220px',
            marginBottom: '1.5rem',
            filter: 'drop-shadow(0 20px 40px rgba(110,231,183,0.3))',
            objectFit: 'cover',
            borderRadius: '50%',
            overflow: 'hidden',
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
          }}
        >
          The Social Platform
          <br />
          <span
            style={{
              background: 'linear-gradient(135deg, #4f7cff, #8b5cf6, #67e8f9, #6ee7b7)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundSize: '300% 300%',
              animation: 'gradient-shift 6s ease infinite',
            }}
          >
            That Does It All
          </span>
        </h1>
        <p
          style={{
            fontSize: '1.2rem',
            color: '#9ca3af',
            maxWidth: '600px',
            margin: '0 auto 2.5rem',
            lineHeight: 1.7,
          }}
        >
          KLIQ365 combines like features of Instagram, TikTok, Facebook, Snapchat & Bigo Live into one stunning
          experience. Connect with our friendly dragon community!
        </p>
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            justifyContent: 'center',
            flexWrap: 'wrap',
          }}
        >
          {onEnter ? (
            <button
              type="button"
              onClick={onEnter}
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
              Start Creating
            </button>
          ) : (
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
              Start Creating
            </Link>
          )}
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
            { value: '50M+', label: 'Active Users' },
            { value: '1B+', label: 'Posts Shared' },
            { value: '99.9%', label: 'Uptime' },
            { value: '150+', label: 'Countries' },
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
      <section
        style={{ position: 'relative', zIndex: 1, padding: '6rem 2rem' }}
      >
        <h2 style={{ textAlign: 'center', fontSize: '2.5rem', fontWeight: 800, marginBottom: '1rem' }}>
          Experience KLIQ365
        </h2>
        <p
          style={{
            textAlign: 'center',
            color: '#9ca3af',
            fontSize: '1.1rem',
            maxWidth: '600px',
            margin: '0 auto 4rem',
          }}
        >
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
            alt="KLIQ365 Mascot"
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
            <p style={{ color: '#9ca3af', lineHeight: 1.7 }}>
              Our adorable mascot represents the spirit of KLIQ365 - friendly, playful, and always
              ready to help you connect. Join millions who've made KLIQ365 their social home!
            </p>
          </div>
        </div>
      </section>

      {/* Features */}
      <section
        id="features"
        style={{ position: 'relative', zIndex: 1, padding: '6rem 2rem' }}
      >
        <h2
          style={{
            textAlign: 'center',
            fontSize: '2.5rem',
            fontWeight: 800,
            marginBottom: '1rem',
          }}
        >
          Everything You Need
        </h2>
        <p
          style={{
            textAlign: 'center',
            color: '#9ca3af',
            fontSize: '1.1rem',
            maxWidth: '600px',
            margin: '0 auto 4rem',
          }}
        >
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
              desc: 'Go live in HD with real-time gifts, multi-guest support, and beauty filters.',
            },
            {
              icon: '🎬',
              gradient: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
              title: 'Immersive Reels',
              desc: 'Create viral short-form videos with trending sounds and AR effects.',
            },
            {
              icon: '💬',
              gradient: 'linear-gradient(135deg, #67e8f9, #4f7cff)',
              title: 'Smart Messaging',
              desc: 'End-to-end encrypted chats, video calls, and AI translation.',
            },
            {
              icon: '🛍️',
              gradient: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
              title: 'Marketplace',
              desc: 'Buy, sell, and discover products with secure payments.',
            },
            {
              icon: '🎮',
              gradient: 'linear-gradient(135deg, #f59e0b, #ef4444)',
              title: 'Gaming Hub',
              desc: 'Play chess, poker, puzzles and more with friends.',
            },
            {
              icon: '📊',
              gradient: 'linear-gradient(135deg, #8b5cf6, #6ee7b7)',
              title: 'Creator Tools',
              desc: 'Advanced analytics, monetization, and AI content assistant.',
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
              <p style={{ color: '#9ca3af', lineHeight: 1.6 }}>{feature.desc}</p>
            </div>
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
            color: '#9ca3af',
            fontSize: '1.1rem',
            maxWidth: '600px',
            margin: '0 auto 4rem',
          }}
        >
          The best features from every platform, made better.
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
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '2fr repeat(6, 1fr)',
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
                alt=""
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
            ['Live + Gifts', '✓', 'Limited', '✓', '✗', '✓', '✓'],
            ['Live Gifts', '✓', 'Limited', '✓', 'Limited', '✗', '✓'],
            ['Short Video', '✓', '✓', '✓', 'Limited', '✓', '✗'],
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
            alt=""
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
            Ready to Join the KLIQ? 🐉
          </h2>
          <p
            style={{
              color: '#9ca3af',
              fontSize: '1.1rem',
              marginBottom: '2rem',
              position: 'relative',
              zIndex: 1,
            }}
          >
            Join millions of creators and connect like never before.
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
            {onEnter ? (
              <>
                <button
                  type="button"
                  onClick={onEnter}
                  style={{
                    padding: '1rem 2.5rem',
                    fontSize: '1.1rem',
                    borderRadius: '16px',
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  iOS App
                </button>
                <button
                  type="button"
                  onClick={onEnter}
                  style={{
                    padding: '1rem 2.5rem',
                    fontSize: '1.1rem',
                    borderRadius: '16px',
                    fontWeight: 600,
                    background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
                    color: 'white',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Android App
                </button>
                <button
                  type="button"
                  onClick={onEnter}
                  style={{
                    padding: '1rem 2.5rem',
                    fontSize: '1.1rem',
                    borderRadius: '16px',
                    fontWeight: 700,
                    background: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
                    color: '#0a0a0f',
                    border: 'none',
                    cursor: 'pointer',
                  }}
                >
                  Web App
                </button>
              </>
            ) : (
              <>
            <Link
              to="/"
              style={{
                padding: '1rem 2.5rem',
                fontSize: '1.1rem',
                borderRadius: '16px',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
                color: 'white',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                display: 'inline-block',
                minHeight: '44px',
                lineHeight: '1.25',
                boxSizing: 'border-box',
              }}
            >
              iOS App
            </Link>
            <Link
              to="/"
              style={{
                padding: '1rem 2.5rem',
                fontSize: '1.1rem',
                borderRadius: '16px',
                fontWeight: 600,
                background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)',
                color: 'white',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                display: 'inline-block',
                minHeight: '44px',
                lineHeight: '1.25',
                boxSizing: 'border-box',
              }}
            >
              Android App
            </Link>
            <Link
              to="/register"
              style={{
                padding: '1rem 2.5rem',
                fontSize: '1.1rem',
                borderRadius: '16px',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
                color: '#0a0a0f',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none',
                display: 'inline-block',
                minHeight: '44px',
                lineHeight: '1.25',
                boxSizing: 'border-box',
              }}
            >
              Web App
            </Link>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer
        style={{
          position: 'relative',
          zIndex: 1,
          padding: '3rem 2rem',
          borderTop: '1px solid rgba(255,255,255,0.1)',
        }}
      >
        <div
          style={{
            maxWidth: '1200px',
            margin: '0 auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.5rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <img
              src={LOGO_URL}
              alt="KLIQ365"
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
            © 2026 KLIQ365 Inc. All rights reserved.
          </p>
          <div
            style={{
              display: 'flex',
              gap: '2rem',
              justifyContent: 'center',
              flexWrap: 'wrap',
            }}
          >
            <Link
              to="/privacy"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontSize: '0.875rem',
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#67e8f9')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Privacy
            </Link>
            <Link
              to="/terms"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontSize: '0.875rem',
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#67e8f9')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Terms
            </Link>
            <Link
              to="/community"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontSize: '0.875rem',
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#67e8f9')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Community
            </Link>
            <Link
              to="/help"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontSize: '0.875rem',
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#67e8f9')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Help
            </Link>
            <Link
              to="/careers"
              style={{
                color: '#9ca3af',
                textDecoration: 'none',
                fontSize: '0.875rem',
                transition: 'color 0.3s',
              }}
              onMouseOver={(e) => (e.currentTarget.style.color = '#67e8f9')}
              onMouseOut={(e) => (e.currentTarget.style.color = '#9ca3af')}
            >
              Careers
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
