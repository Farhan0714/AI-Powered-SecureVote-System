import React from 'react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-grid">
          <div className="footer-brand">
            <Link to="/" className="brand" style={{ color: 'var(--text-title)' }}>
              <div className="emblem">🗳️</div>
              <div className="brand-text">
                <div className="brand-top">Blockchain Secured</div>
                <div className="brand-bottom">SecureVote</div>
              </div>
            </Link>
            <p>
              A tamper-proof, face-verified, blockchain-anchored democratic voting
              platform — built as a transparent, free and open-source civic project.
            </p>
          </div>

          <div className="footer-col">
            <h4>Account</h4>
            <Link to="/signup">Create Account</Link>
            <Link to="/login">Sign In</Link>
            <Link to="/register">Voter Application</Link>
            <Link to="/vote">Cast Vote</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
