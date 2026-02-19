import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import SEOEnhanced from '../components/SEOEnhanced';

// Prefer local logo; fallback to Supabase (project may have kliq365_logo.png in public/)
const LOGO_URL = '/kliq365_logo.png';
const MASCOT_LOGO = '/kliq365_mascot.png';

/** @param {{ onEnter?: () => void }} props - onEnter: callback when user chooses to enter the app (Log In, Get Started, etc.) */
export default function Showcase({ onEnter }) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.style.opacity = '1';
            entry.target.style.transform = 'translateY(0)';
          }
        });
      },
      { threshold: 0.1 }
    );

    document.querySelectorAll('.fade-in').forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(30px)';
      el.style.transition = 'all 0.6s ease-out';
      observer.observe(el);
    });

    return () => observer.disconnect();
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
        title="KLIQ365 - The #1 All-in-One Social Platform 2026 | Connect & Create"
        description="KLIQ365 combines Instagram, TikTok, Facebook, Snapchat & Bigo Live in one app. Post, go live, create reels, message friends, play games & shop. Join free today!"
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
              to={createPageUrl('Home')}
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
          <Link to={"/register"} style={{ textDecoration: 'none' }}>
            <button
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
          </Link>
          )}
          {onEnter ? (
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
                transition: 'all 0.3s',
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
              Download App
            </button>
          ) : (
          <Link to={createPageUrl('Home')} style={{ textDecoration: 'none' }}>
            <button
              style={{
                padding: '1rem 2.5rem',
                fontSize: '1.1rem',
                borderRadius: '16px',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #6ee7b7, #67e8f9)',
                color: '#0a0a0f',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.3s',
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
              Download App
            </button>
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

      {/* Phone Showcase - abbreviated for length; same structure as original */}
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
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <div
            className="animate-float showcase-phone"
            style={{
              width: '375px',
              height: '812px',
              background: '#12121a',
              borderRadius: '50px',
              overflow: 'hidden',
              border: '8px solid #1a1a1a',
              boxShadow:
                '0 50px 100px -20px rgba(0,0,0,0.8), 0 0 80px rgba(79,124,255,0.15)',
              position: 'relative',
            }}
          >
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '50%',
                transform: 'translateX(-50%)',
                width: '120px',
                height: '35px',
                background: '#000',
                borderRadius: '20px',
                zIndex: 10,
              }}
            />
            <div
              style={{
                width: '100%',
                height: '100%',
                background: '#0a0a0f',
                overflowY: 'auto',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '8px 24px',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 600,
                }}
              >
                <span>9:41</span>
                <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                  <svg width="16" height="16" fill="white" viewBox="0 0 24 24">
                    <path d="M2 17l10-13 10 13z" />
                  </svg>
                  <svg width="16" height="16" fill="white" viewBox="0 0 24 24">
                    <path d="M1 9l2 2c5-5 13-5 18 0l2-2C17 3 7 3 1 9zm8 8l3 3 3-3a4 4 0 00-6 0zm-4-4l2 2c3-3 7-3 10 0l2-2c-4-4-10-4-14 0z" />
                  </svg>
                  <svg width="20" height="20" fill="white" viewBox="0 0 24 24">
                    <rect x="2" y="7" width="18" height="10" rx="2" />
                  </svg>
                </div>
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  padding: '12px 16px',
                  alignItems: 'center',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <img
                    src={LOGO_URL}
                    alt="KLIQ365"
                    style={{
                      width: '38px',
                      height: '38px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                    }}
                  />
                  <div style={{ fontSize: '17px', fontWeight: 800 }}>
                    <span style={{ color: '#4f7cff' }}>KL</span>
                    <span style={{ color: '#8b5cf6' }}>IQ</span>
                    <span style={{ color: '#67e8f9' }}>365</span>
                  </div>
                </div>
              </div>
              <div
                style={{
                  padding: '12px 16px',
                  display: 'flex',
                  gap: '12px',
                  overflowX: 'auto',
                }}
              >
                {[
                  {
                    name: 'Add Story',
                    img: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150',
                    ring: 'rgba(255,255,255,0.2)',
                    add: true,
                    muted: true,
                  },
                  {
                    name: 'sarah',
                    img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
                    ring: 'linear-gradient(135deg, #ef4444, #ec4899)',
                    live: true,
                  },
                  {
                    name: 'mike',
                    img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
                    ring: 'linear-gradient(135deg, #4f7cff, #8b5cf6, #6ee7b7)',
                  },
                  {
                    name: 'emma',
                    img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150',
                    ring: 'linear-gradient(135deg, #4f7cff, #8b5cf6, #6ee7b7)',
                  },
                ].map((story, i) => (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '6px',
                      flexShrink: 0,
                    }}
                  >
                    <div
                      style={{
                        padding: '2.5px',
                        borderRadius: '50%',
                        background: story.ring,
                      }}
                    >
                      <div
                        style={{
                          padding: '2px',
                          borderRadius: '50%',
                          background: '#0a0a0f',
                          position: 'relative',
                        }}
                      >
                        <img
                          src={story.img}
                          alt=""
                          style={{
                            width: '64px',
                            height: '64px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            display: 'block',
                          }}
                        />
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: '11px',
                        color: story.muted ? '#6b7280' : 'white',
                      }}
                    >
                      {story.name}
                    </span>
                  </div>
                ))}
              </div>
              {/* Post */}
              <div style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ padding: '2px', borderRadius: '50%', background: 'linear-gradient(135deg, #4f7cff, #8b5cf6, #6ee7b7)' }}>
                      <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150" alt="" style={{ width: '36px', height: '36px', borderRadius: '50%', border: '2px solid #0a0a0f', display: 'block' }} />
                    </div>
                    <div>
                      <div style={{ fontSize: '14px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                        sarah_creates
                        <div style={{ width: '16px', height: '16px', borderRadius: '50%', background: 'linear-gradient(135deg, #4f7cff, #67e8f9)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12" /></svg>
                        </div>
                      </div>
                      <div style={{ fontSize: '11px', color: '#6b7280' }}>2h ago</div>
                    </div>
                  </div>
                  <svg width="20" height="20" fill="none" stroke="#9ca3af" strokeWidth="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /><circle cx="5" cy="12" r="1" /></svg>
                </div>
                <img src="https://images.unsplash.com/photo-1634017839464-5c339bbe3c86?w=800" alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block' }} />
                <div style={{ padding: '12px 16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', gap: '16px' }}>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="#ef4444" stroke="#ef4444" strokeWidth="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" /></svg>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" /></svg>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" /></svg>
                    </div>
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z" /></svg>
                  </div>
                  <div style={{ fontSize: '14px', fontWeight: 600, marginBottom: '4px' }}>12,847 likes</div>
                  <div style={{ fontSize: '14px' }}><strong>sarah_creates</strong> Just launched my new collection! 🎨✨ #KLIQ365</div>
                </div>
              </div>
              {/* Bottom Nav */}
              <div style={{ position: 'sticky', bottom: 0, left: 0, right: 0, padding: '12px 24px', background: 'linear-gradient(to top, #0a0a0f, transparent)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center', background: 'rgba(10,10,15,0.95)', backdropFilter: 'blur(20px)', padding: '8px 0', borderRadius: '20px' }}>
                  <div style={{ padding: '12px', borderRadius: '16px', background: 'rgba(79,124,255,0.15)' }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z" /></svg>
                  </div>
                  <div style={{ padding: '12px' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg></div>
                  <div style={{ padding: '12px', borderRadius: '16px', background: 'linear-gradient(135deg, #4f7cff, #8b5cf6)' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" /><line x1="12" y1="8" x2="12" y2="16" /><line x1="8" y1="12" x2="16" y2="12" /></svg></div>
                  <div style={{ padding: '12px' }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2"><rect x="2" y="2" width="20" height="20" rx="2.18" /><line x1="7" y1="2" x2="7" y2="22" /><line x1="17" y1="2" x2="17" y2="22" /></svg></div>
                  <div style={{ padding: '12px' }}><img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150" style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} alt="" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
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
            <Link to={createPageUrl('Home')} style={{ textDecoration: 'none' }}>
              <button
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
            </Link>
            <Link to={createPageUrl('Home')} style={{ textDecoration: 'none' }}>
              <button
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
            </Link>
            <Link to={"/register"} style={{ textDecoration: 'none' }}>
              <button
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
