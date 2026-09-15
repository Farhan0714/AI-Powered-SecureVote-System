import React from 'react';
import { Link } from 'react-router-dom';

const steps = [
  {
    icon: '📝',
    title: 'Create your account',
    text: 'Sign up in seconds with email OTP verification. Your account is protected with encrypted authentication.'
  },
  {
    icon: '📄',
    title: 'Submit voter application',
    text: 'Fill out your voter details and upload your official ID proof for administrative verification.'
  },
  {
    icon: '🔑',
    title: 'Get unique voting code',
    text: 'Once approved by the election authority, you receive a private 6-character authorization code.'
  },
  {
    icon: '🗳️',
    title: 'Cast your vote',
    text: 'Select your candidate and enter your unique authorization code to record your vote securely.'
  }
];

const features = [
  {
    icon: '🛡️',
    title: 'JWT & OTP Authentication',
    text: 'Industry-standard JWT authentication coupled with multi-factor Email OTP verification.'
  },
  {
    icon: '📋',
    title: 'Admin Verification Workflow',
    text: 'Rigorous administrative verification of voter applications before issuing voting credentials.'
  },
  {
    icon: '🔐',
    title: 'Authorization Code Protection',
    text: 'Single-use unique 6-character alphanumeric code prevents double voting and unauthorized access.'
  },
  {
    icon: '⏱️',
    title: 'Time-Windowed Voting Phase',
    text: 'Election admins toggle voting windows to ensure casting is strictly restricted to scheduled hours.'
  },
  {
    icon: '📊',
    title: 'Official Results Publishing',
    text: 'Transparent result tallying and publication once the election voting window closes.'
  }
];

export default function Home() {
  return (
    <div className="lp">
      <section className="lp-hero">
        <div className="lp-hero-badge">
          <span>🛡️ OTP Verified</span>
          <span>·</span>
          <span>📋 Admin Approved</span>
          <span>·</span>
          <span>🗳️ Secure E-Voting</span>
        </div>

        <h1 className="lp-hero-title">
          Secure, transparent <span className="grad-text">E-Voting System</span>
        </h1>

        <p className="lp-hero-sub">
          SecureVote provides a streamlined, secure platform for user registration,
          voter credentialing, scheduled election phases, and official results tallying.
        </p>

        <div className="lp-actions">
          <Link to="/signup" className="btn btn-primary btn-lg">Create Your Account →</Link>
          <Link to="/login" className="btn btn-secondary btn-lg">Sign In</Link>
        </div>

        <div className="lp-stats">
          <div className="lp-stat">
            <span>256-bit</span>
            <label>Encrypted JWT Auth</label>
          </div>
          <div className="lp-stat">
            <span>6-Char</span>
            <label>Unique Auth Code</label>
          </div>
          <div className="lp-stat">
            <span>100%</span>
            <label>Admin Verified</label>
          </div>
        </div>
      </section>

      <section className="lp-section">
        <p className="lp-eyebrow">How it works</p>
        <h2 className="lp-title">Four steps to cast your vote</h2>
        <p className="lp-subtitle">
          From account setup to ballot submission — every step ensures administrative integrity and voter confidence.
        </p>

        <div className="lp-steps">
          {steps.map((s, i) => (
            <div className="lp-step" key={s.title}>
              <div className="lp-step-num">{i + 1}</div>
              <span className="lp-step-icon">{s.icon}</span>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-section">
        <p className="lp-eyebrow">Platform</p>
        <h2 className="lp-title">Core System Features</h2>
        <p className="lp-subtitle">
          Designed for security, clarity, and ease of use.
        </p>

        <div className="bento">
          {features.map((f, i) => (
            <div className={`bento-card ${i === 0 ? 'feature-highlight' : ''}`} key={f.title}>
              <div className="bento-icon">{f.icon}</div>
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="lp-cta">
        <h2>Ready to participate?</h2>
        <p>
          Register your account today and prepare for the upcoming election.
        </p>
        <div className="lp-actions">
          <Link to="/signup" className="btn btn-primary btn-lg">Get Started Free</Link>
          <Link to="/login" className="btn btn-secondary btn-lg">Sign In</Link>
        </div>
      </section>
    </div>
  );
}
