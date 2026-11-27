import { Store } from 'lucide-react';
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import {
  getPasswordChecklist,
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const checklist = getPasswordChecklist(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const errors: Record<string, string> = {};
    const nameErr = validateName(name);
    const emailErr = validateEmail(email);
    const addrErr = validateAddress(address);
    const pwdErr = validatePassword(password);

    if (nameErr) errors.name = nameErr;
    if (emailErr) errors.email = emailErr;
    if (addrErr) errors.address = addrErr;
    if (pwdErr) errors.password = pwdErr;

    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        address: address.trim(),
        password,
      });
      navigate('/stores', { replace: true });
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Registration failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand" style={{ justifyContent: 'center' }}>
            <span className="brand-icon">
              <Store size={18} />
            </span>
            <span>StoreRate</span>
          </div>
          <h1>Create Normal User Account</h1>
          <p>Sign up to browse stores and submit ratings</p>
        </div>

        {formError && <div className="alert alert-error">{formError}</div>}

        <form className="form-stack" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">
              <span>Full Name</span>
              <span className="char-hint">{name.trim().length}/60 (min 20)</span>
            </label>
            <input
              id="reg-name"
              type="text"
              className={`input ${fieldErrors.name ? 'input-error' : ''}`}
              placeholder="At least 20 characters (e.g. Jonathan Normal Platform User)"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              className={`input ${fieldErrors.email ? 'input-error' : ''}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-address">
              <span>Address</span>
              <span className="char-hint">{address.trim().length}/400</span>
            </label>
            <textarea
              id="reg-address"
              rows={2}
              className={`textarea ${fieldErrors.address ? 'input-error' : ''}`}
              placeholder="Your street address, city, state"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
            />
            {fieldErrors.address && (
              <span className="field-error">{fieldErrors.address}</span>
            )}
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-password">
              Password
            </label>
            <input
              id="reg-password"
              type="password"
              className={`input ${fieldErrors.password ? 'input-error' : ''}`}
              placeholder="8-16 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <ul className="password-rules">
              <li className={checklist.lengthValid ? 'valid' : ''}>
                8 to 16 characters
              </li>
              <li className={checklist.hasUppercase ? 'valid' : ''}>
                At least one uppercase letter (A-Z)
              </li>
              <li className={checklist.hasSpecial ? 'valid' : ''}>
                At least one special character (!@#$...)
              </li>
            </ul>
            {fieldErrors.password && (
              <span className="field-error">{fieldErrors.password}</span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>

        <p style={{ textAlign: 'center', marginTop: '1.1rem', fontSize: '0.88rem' }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  );
}
