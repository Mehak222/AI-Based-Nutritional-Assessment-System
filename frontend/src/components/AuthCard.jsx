import React, { useState } from 'react';
import { LoginForm } from './LoginForm';
import { SignupForm } from './SignupForm';
import { Activity } from 'lucide-react';

export const AuthCard = ({ onAuthSuccess, setToast, initialTab = 'login', onBack }) => {
  const [activeTab, setActiveTab] = useState(initialTab); // 'login' | 'signup'

  return (
    <div className="auth-card-wrapper">
      <div className="brand-badge">
        <Activity className="brand-icon" size={24} />
        <span>NutriScan</span>
      </div>

      {onBack && <button className="auth-back" type="button" onClick={onBack}>← Back to home</button>}

      <div className="auth-tabs">
        <button
          className={`auth-tab ${activeTab === 'login' ? 'active' : ''}`}
          onClick={() => setActiveTab('login')}
        >
          Log In
        </button>
        <button
          className={`auth-tab ${activeTab === 'signup' ? 'active' : ''}`}
          onClick={() => setActiveTab('signup')}
        >
          Sign Up
        </button>
      </div>

      <div className="auth-card-body">
        {activeTab === 'login' ? (
          <LoginForm
            onLogin={(user) => {
              setToast({ type: 'success', message: `Welcome back, ${user.firstName}!` });
              onAuthSuccess(user, false);
            }}
            onSwitchToSignup={() => setActiveTab('signup')}
            setToast={setToast}
          />
        ) : (
          <SignupForm
            onSignup={(user) => {
              setToast({ type: 'success', message: 'Account created successfully!' });
              onAuthSuccess(user, true);
            }}
            onSwitchToLogin={() => setActiveTab('login')}
            setToast={setToast}
          />
        )}
      </div>
    </div>
  );
};
