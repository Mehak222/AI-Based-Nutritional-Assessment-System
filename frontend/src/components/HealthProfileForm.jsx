import React, { useState } from 'react';
import { readApiJson } from '../utils/api';

const restrictions = ['Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'Nut allergy'];

export const HealthProfileForm = ({ user, onComplete, setToast }) => {
  const [formData, setFormData] = useState({
    age: '', sex: 'Female', height_cm: '', weight_kg: '',
    activity_level: 'Lightly active', health_goal: 'Improve energy', dietary_restrictions: []
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateField = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const toggleRestriction = (restriction) => {
    setFormData((current) => ({
      ...current,
      dietary_restrictions: current.dietary_restrictions.includes(restriction)
        ? current.dietary_restrictions.filter((item) => item !== restriction)
        : [...current.dietary_restrictions, restriction]
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user.id,
          age: Number(formData.age),
          sex: formData.sex,
          height_cm: Number(formData.height_cm),
          weight_kg: Number(formData.weight_kg),
          activity_level: formData.activity_level,
          health_goal: formData.health_goal,
          dietary_restrictions: formData.dietary_restrictions
        })
      });
      await readApiJson(response, 'Could not save your health profile.');
      onComplete();
    } catch (err) {
      const message = err instanceof TypeError
        ? 'Cannot reach the profile server. Make sure the FastAPI backend is running and try again.'
        : err.message;
      setError(message);
      setToast({ type: 'error', message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="profile-card-wrapper">
      <form className="profile-form" onSubmit={handleSubmit}>
        <header className="profile-header">
          <h1>Your health profile</h1>
          <p>We use this to personalize RDA targets and meal filters.</p>
        </header>
        <div className="profile-grid">
          <label>Age<input name="age" type="number" min="1" max="120" required value={formData.age} onChange={updateField} /></label>
          <label>Sex<select name="sex" value={formData.sex} onChange={updateField}><option>Female</option><option>Male</option></select></label>
          <label>Height (cm)<input name="height_cm" type="number" min="1" required value={formData.height_cm} onChange={updateField} /></label>
          <label>Weight (kg)<input name="weight_kg" type="number" min="1" step="0.1" required value={formData.weight_kg} onChange={updateField} /></label>
        </div>
        <label className="profile-full-field">Activity level<select name="activity_level" value={formData.activity_level} onChange={updateField}><option>Sedentary</option><option>Lightly active</option><option>Moderately active</option><option>Very active</option></select></label>
        <label className="profile-full-field">Health goal<input name="health_goal" value={formData.health_goal} onChange={updateField} placeholder="e.g. Improve energy" /></label>
        <fieldset className="restrictions-fieldset"><legend>Dietary restrictions</legend><div className="restriction-options">{restrictions.map((restriction) => <label className="restriction-chip" key={restriction}><input type="checkbox" checked={formData.dietary_restrictions.includes(restriction)} onChange={() => toggleRestriction(restriction)} /><span>{restriction}</span></label>)}</div></fieldset>
        {error && <p className="error-text global-error">{error}</p>}
        <button className="profile-submit-btn" type="submit" disabled={loading}>{loading ? 'Saving profile...' : 'Save & go to dashboard'}</button>
      </form>
    </main>
  );
};
