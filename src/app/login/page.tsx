'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';


export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await res.json();

        if (res.ok && data.success) {
          if (auth) {
            await signInWithEmailAndPassword(auth, email, password);
          }
          router.push('/');
          router.refresh();
        } else {
          setError(data.error || 'Incorrect credentials.');
          setLoading(false);
        }
    } catch (err) {
      console.error('Login error:', err);
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1 className="login-brand">Conie Bakes</h1>
        <p className="login-subtitle">Administrator Portal</p>
        
        <form onSubmit={handleLoginSubmit} className="login-form">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              required
              placeholder="admin@coniebakes.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              required
              placeholder="Enter administrator password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="form-input"
            />
          </div>

          {error && (
            <div className="error-message">⚠️ {error}</div>
          )}

          <button type="submit" disabled={loading} className="btn-submit">
            {loading ? 'Authenticating...' : 'Sign In'}
          </button>
        </form>
      </div>
            <style dangerouslySetInnerHTML={{ __html: `
        :root {
          --admin-crimson: #8B1A1A;
          --admin-dark: #120D0C;
          --admin-cream: #FAF9F6;
          --admin-border: #E6DDD0;
          --admin-gold: #C9A84C;
        }
        
        body {
          background-color: var(--admin-cream) !important;
          margin: 0;
          padding: 0;
          font-family: 'Outfit', sans-serif !important;
        }

        .login-container {
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: linear-gradient(135deg, #1E1A19 0%, #120D0C 100%);
          padding: 20px;
        }
        
        .login-card {
          background-color: #FFFFFF;
          border-radius: 12px;
          border: 1px solid var(--admin-border);
          box-shadow: 0 10px 40px rgba(0,0,0,0.3);
          padding: 40px;
          width: 100%;
          max-width: 400px;
          text-align: center;
          animation: slideUp 0.5s ease-out forwards;
        }
        @keyframes slideUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }

        .login-brand {
          font-family: 'Playfair Display', serif;
          font-size: 32px;
          color: var(--admin-crimson);
          margin-bottom: 4px;
        }
        .login-subtitle {
          font-size: 13px;
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: var(--admin-gold);
          margin-bottom: 30px;
        }

        .login-form {
          text-align: left;
        }
        
        .form-group {
          margin-bottom: 20px;
          display: flex;
          flex-direction: column;
          gap: 6px;
        }
        .form-label {
          font-size: 13px;
          font-weight: 600;
          color: #2E2522;
        }
        .form-input {
          font-size: 15px;
          border: 1.5px solid var(--admin-border);
          border-radius: 6px;
          padding: 12px;
          width: 100%;
          outline: none;
          transition: all 0.3s ease;
        }
        .form-input:focus {
          border-color: var(--admin-gold);
          box-shadow: 0 0 10px rgba(201, 168, 76, 0.15);
        }

        .error-message {
          background-color: #FFEBEE;
          color: #C62828;
          border: 1px solid #FFCDD2;
          padding: 10px;
          border-radius: 6px;
          font-size: 13px;
          margin-bottom: 20px;
          font-weight: 500;
        }

        .btn-submit {
          width: 100%;
          background-color: var(--admin-crimson);
          color: #FFFFFF;
          border: none;
          padding: 14px;
          border-radius: 6px;
          font-size: 15px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.3s ease;
        }
        .btn-submit:hover:not(:disabled) {
          background-color: #661010;
        }
        .btn-submit:disabled {
          background-color: #CFD8DC;
          cursor: not-allowed;
        }
      `}} />
    </div>
  );
}