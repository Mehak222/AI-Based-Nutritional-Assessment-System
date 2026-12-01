import React, { useState } from 'react';
import { Mail, Lock, Eye, EyeOff, LogIn } from 'lucide-react';
import { validateEmail } from '../utils/validator';
import { readApiJson } from '../utils/api';

export const LoginForm = ({ onLogin, onSwitchToSignup, setToast }) => {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    rememberMe: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.email) {
      newErrors.email = 'Email address is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setToast({ type: 'error', message: 'Please fix the errors before submitting.' });
      return;
    }

    setLoading(true);

    try {
      // POST request to FastAPI backend to verify against SQLite database
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password
        }),
      });

      const data = await readApiJson(response, 'Invalid login credentials');

      setToast({ type: 'success', message: `Welcome back, ${data.first_name}!` });

      onLogin({
        id: data.id,
        firstName: data.first_name,
        lastName: data.last_name,
        email: data.email
      });
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Cannot reach the login server. Make sure the FastAPI backend is running and try again.'
        : err.message || 'Login failed';
      setErrors({ global: message });
      setToast({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="form-header">
        <h2>Welcome Back</h2>
        <p>Access your personalized nutritional assessment dashboard</p>
      </div>

      <div className="input-group">
        <label htmlFor="login-email">Email Address</label>
        <div className={`input-wrapper ${errors.email ? 'input-error' : ''}`}>
          <Mail className="input-icon" size={18} />
          <input
            id="login-email"
            type="email"
            name="email"
            placeholder="name@example.com"
            value={formData.email}
            onChange={handleChange}
          />
        </div>
        {errors.email && <span className="error-text">{errors.email}</span>}
      </div>

      <div className="input-group">
        <div className="label-row">
          <label htmlFor="login-password">Password</label>
          <a href="#forgot" className="forgot-link" onClick={(e) => { e.preventDefault(); setToast({ type: 'info', message: 'Password reset feature coming soon!' }); }}>
            Forgot Password?
          </a>
        </div>
        <div className={`input-wrapper ${errors.password ? 'input-error' : ''}`}>
          <Lock className="input-icon" size={18} />
          <input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            name="password"
            placeholder="••••••••"
            value={formData.password}
            onChange={handleChange}
          />
          <button
            type="button"
            className="toggle-password-btn"
            onClick={() => setShowPassword(!showPassword)}
            tabIndex={-1}
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.password && <span className="error-text">{errors.password}</span>}
      </div>

      {errors.global && <span className="error-text global-error">{errors.global}</span>}

      <div className="options-row">
        <label className="checkbox-label">
          <input
            type="checkbox"
            name="rememberMe"
            checked={formData.rememberMe}
            onChange={handleChange}
          />
          <span>Remember me on this device</span>
        </label>
      </div>

      <button type="submit" className="submit-btn" disabled={loading}>
        {loading ? (
          <span className="spinner"></span>
        ) : (
          <>
            <LogIn size={18} /> Log In
          </>
        )}
      </button>

      <div className="switch-auth-prompt">
        <span>Don't have an account?</span>{' '}
        <button type="button" className="switch-link" onClick={onSwitchToSignup}>
          Sign Up
        </button>
      </div>
    </form>
  );
};
