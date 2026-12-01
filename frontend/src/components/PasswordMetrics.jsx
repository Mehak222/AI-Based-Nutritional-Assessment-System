import React from 'react';
import { Check, X, ShieldAlert, ShieldCheck } from 'lucide-react';

export const PasswordMetrics = ({ metrics, showMatch = true }) => {
  const {
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialChar,
    isMinLength,
    isMatching,
    strengthLabel,
    strengthPercentage,
    strengthColor
  } = metrics;

  const criteriaList = [
    { label: 'At least 1 Uppercase letter (A-Z)', met: hasUppercase },
    { label: 'At least 1 Lowercase letter (a-z)', met: hasLowercase },
    { label: 'At least 1 Number (0-9)', met: hasNumber },
    { label: 'At least 1 Special character (!@#$%...)', met: hasSpecialChar },
    { label: 'Minimum 8 characters length', met: isMinLength },
  ];

  if (showMatch) {
    criteriaList.push({ label: 'Passwords match', met: isMatching });
  }

  return (
    <div className="password-metrics-container">
      <div className="strength-bar-wrapper">
        <div className="strength-header">
          <span className="strength-title">
            Password Strength: <strong style={{ color: strengthColor }}>{strengthLabel}</strong>
          </span>
          <span className="strength-icon">
            {metrics.passedCriteria === 5 ? (
              <ShieldCheck size={18} color="#10b981" />
            ) : (
              <ShieldAlert size={18} color="#f59e0b" />
            )}
          </span>
        </div>
        <div className="strength-track">
          <div
            className="strength-fill"
            style={{
              width: `${strengthPercentage}%`,
              backgroundColor: strengthColor
            }}
          />
        </div>
      </div>

      <ul className="metrics-checklist">
        {criteriaList.map((item, idx) => (
          <li key={idx} className={`metric-item ${item.met ? 'met' : 'unmet'}`}>
            <span className="metric-icon">
              {item.met ? (
                <Check size={14} className="icon-check" />
              ) : (
                <X size={14} className="icon-x" />
              )}
            </span>
            <span className="metric-text">{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
