import React from 'react';
import { Link } from 'react-router-dom';

const steps = [
  {
    title: 'Create your account',
    text: 'Sign up in seconds with email OTP verification. Your account is protected with encrypted authentication.'
  },
  {
    title: 'Submit voter application',
    text: 'Fill out your voter details, upload your official ID proof, and complete a live webcam face capture.'
  },
  {
    title: 'Get unique voting code',
    text: 'Once approved by the election authority, you receive a private 6-character authorization code.'
  },
  {
    title: 'Cast your vote on-chain',
    text: 'Enter your unique authorization code and verify your identity to record your vote into the blockchain ledger.'
  }
];

const features = [

];

export default function Home() {
  return (
    <div className="lp">
      <section className="lp-hero">
        <h1 className="lp-hero-title">
          Secure, transparent <span className="grad-text">Blockchain Voting</span>
        </h1>

        <p className="lp-hero-sub">
          SecureVote combines cryptographic ledgers,
          consensus, biometric verification, and a public audit for verifiable, tamper-resistant elections.
        </p>

        <div className="lp-actions">
          <Link to="/signup" className="btn btn-primary btn-lg">Create Your Account →</Link>
          <Link to="/login" className="btn btn-secondary btn-lg">Sign In</Link>
        </div>

      </section>

      <section className="lp-section">
        <p className="lp-eyebrow">How it works</p>
        <h2 className="lp-title">Four steps to a verified vote</h2>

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

    </div>
  );
}
