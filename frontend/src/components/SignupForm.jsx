import React, { useState, useMemo } from 'react';
import { User, Mail, Lock, Eye, EyeOff, UserPlus } from 'lucide-react';
import { checkPasswordMetrics, validateEmail } from '../utils/validator';
import { readApiJson } from '../utils/api';
import { PasswordMetrics } from './PasswordMetrics';

export const SignupForm = ({ onSignup, onSwitchToLogin, setToast }) => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const metrics = useMemo(() => {
    return checkPasswordMetrics(formData.password, formData.confirmPassword);
  }, [formData.password, formData.confirmPassword]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const newErrors = {};

    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required';
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email address is required';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (!formData.password) {
      newErrors.password = 'Password is required';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Confirm password is required';
    }

    if (!metrics.isAllValid) {
      newErrors.metrics = 'Password does not meet all required security metrics.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setToast({
        type: 'error',
        message: 'Please fill all fields and meet password requirements.'
      });
      return;
    }

    setLoading(true);

    try {
      // POST request to FastAPI backend connected to SQLite database
      const response = await fetch('/api/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          first_name: formData.firstName.trim(),
          last_name: formData.lastName.trim(),
          email: formData.email.trim(),
          password: formData.password,
          confirm_password: formData.confirmPassword
        }),
      });

      const data = await readApiJson(response, 'Failed to register account');

      setToast({
        type: 'success',
        message: 'Account registered successfully in SQLite database!'
      });

      onSignup({
        id: data.id,
        firstName: data.first_name,
        lastName: data.last_name,
        email: data.email
      });
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Cannot reach the registration server. Make sure the FastAPI backend is running and try again.'
        : err.message || 'Registration failed';
      setErrors({ global: message });
      setToast({
        type: 'error',
        message
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <div className="form-header">
        <h2>Create Account</h2>
        <p>Join the AI-Based Nutritional Assessment System</p>
      </div>

      <div className="form-row">
        <div className="input-group">
          <label htmlFor="signup-firstname">First Name</label>
          <div className={`input-wrapper ${errors.firstName ? 'input-error' : ''}`}>
            <User className="input-icon" size={18} />
            <input
              id="signup-firstname"
              type="text"
              name="firstName"
              placeholder="John"
              value={formData.firstName}
              onChange={handleChange}
            />
          </div>
          {errors.firstName && <span className="error-text">{errors.firstName}</span>}
        </div>

        <div className="input-group">
          <label htmlFor="signup-lastname">Last Name</label>
          <div className={`input-wrapper ${errors.lastName ? 'input-error' : ''}`}>
            <User className="input-icon" size={18} />
            <input
              id="signup-lastname"
              type="text"
              name="lastName"
              placeholder="Doe"
              value={formData.lastName}
              onChange={handleChange}
            />
          </div>
          {errors.lastName && <span className="error-text">{errors.lastName}</span>}
        </div>
      </div>

      <div className="input-group">
        <label htmlFor="signup-email">Email Address</label>
        <div className={`input-wrapper ${errors.email ? 'input-error' : ''}`}>
          <Mail className="input-icon" size={18} />
          <input
            id="signup-email"
            type="email"
            name="email"
            placeholder="john.doe@example.com"
            value={formData.email}
            onChange={handleChange}
          />
        </div>
        {errors.email && <span className="error-text">{errors.email}</span>}
      </div>

      <div className="input-group">
        <label htmlFor="signup-password">Password</label>
        <div className={`input-wrapper ${errors.password ? 'input-error' : ''}`}>
          <Lock className="input-icon" size={18} />
          <input
            id="signup-password"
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

      <div className="input-group">
        <label htmlFor="signup-confirmpassword">Confirm Password</label>
        <div className={`input-wrapper ${errors.confirmPassword ? 'input-error' : ''}`}>
          <Lock className="input-icon" size={18} />
          <input
            id="signup-confirmpassword"
            type={showConfirmPassword ? 'text' : 'password'}
            name="confirmPassword"
            placeholder="••••••••"
            value={formData.confirmPassword}
            onChange={handleChange}
          />
          <button
            type="button"
            className="toggle-password-btn"
            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
            tabIndex={-1}
          >
            {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>
        {errors.confirmPassword && <span className="error-text">{errors.confirmPassword}</span>}
      </div>

      {/* Password Metrics Display */}
      {formData.password.length > 0 && (
        <PasswordMetrics metrics={metrics} showMatch={true} />
      )}

      {errors.global && <span className="error-text global-error">{errors.global}</span>}
      {errors.metrics && <span className="error-text global-error">{errors.metrics}</span>}

      <button
        type="submit"
        className="submit-btn"
        disabled={loading || (formData.password.length > 0 && !metrics.isAllValid)}
      >
        {loading ? (
          <span className="spinner"></span>
        ) : (
          <>
            <UserPlus size={18} /> Create Account
          </>
        )}
      </button>

      <div className="switch-auth-prompt">
        <span>Already have an account?</span>{' '}
        <button type="button" className="switch-link" onClick={onSwitchToLogin}>
          Log In
        </button>
      </div>
    </form>
  );
};
