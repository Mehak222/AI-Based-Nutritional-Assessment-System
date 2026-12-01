/**
 * Evaluates password strength and criteria metrics.
 * 
 * Criteria required:
 * - Uppercase letter (A-Z)
 * - Lowercase letter (a-z)
 * - Number (0-9)
 * - Special character (!@#$%^&*...)
 * - Minimum length (8+)
 * - Password match with confirm password
 */

export const checkPasswordMetrics = (password, confirmPassword = '') => {
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/.test(password);
  const isMinLength = password.length >= 8;
  const isMatching = confirmPassword.length > 0 && password === confirmPassword;

  const passedCriteria = [hasUppercase, hasLowercase, hasNumber, hasSpecialChar, isMinLength].filter(Boolean).length;
  
  let strengthLabel = 'Weak';
  let strengthPercentage = (passedCriteria / 5) * 100;
  let strengthColor = '#ef4444'; // Red

  if (passedCriteria <= 2) {
    strengthLabel = 'Weak';
    strengthColor = '#ef4444';
  } else if (passedCriteria === 3 || passedCriteria === 4) {
    strengthLabel = 'Medium';
    strengthColor = '#f59e0b'; // Amber
  } else if (passedCriteria === 5) {
    strengthLabel = 'Strong';
    strengthColor = '#10b981'; // Emerald
  }

  const isAllValid = hasUppercase && hasLowercase && hasNumber && hasSpecialChar && isMinLength && isMatching;

  return {
    hasUppercase,
    hasLowercase,
    hasNumber,
    hasSpecialChar,
    isMinLength,
    isMatching,
    passedCriteria,
    strengthLabel,
    strengthPercentage,
    strengthColor,
    isAllValid
  };
};

export const validateEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email.trim());
};
