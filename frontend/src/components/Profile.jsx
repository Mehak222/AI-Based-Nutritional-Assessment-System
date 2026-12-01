import React, { useEffect, useState } from 'react';
import { readApiJson } from '../utils/api';

const restrictions = ['Vegetarian', 'Vegan', 'Gluten-free', 'Dairy-free', 'Nut allergy'];
const blank = { full_name: '', email: '', current_password: '', new_password: '', confirm_new_password: '', age: '', sex: 'Female', height_cm: '', weight_kg: '', activity_level: 'Lightly active', health_goal: 'Improve energy', dietary_restrictions: [] };

export const Profile = ({ user, setToast, onUserUpdate }) => {
  const [form, setForm] = useState(blank);
  const [loading, setLoading] = useState(true);
  const [savingAccount, setSavingAccount] = useState(false);
  const [savingHealth, setSavingHealth] = useState(false);

  useEffect(() => {
    fetch(`/api/profile/${user.id}`).then((response) => readApiJson(response, 'Could not load your profile.')).then((data) => setForm((current) => ({ ...current, ...data, full_name: `${data.first_name} ${data.last_name}`.trim() }))).catch((error) => setToast({ type: 'error', message: error.message || 'Could not load your profile.' })).finally(() => setLoading(false));
  }, [setToast, user.id]);

  const setField = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  const toggleRestriction = (value) => setForm((current) => ({ ...current, dietary_restrictions: current.dietary_restrictions.includes(value) ? current.dietary_restrictions.filter((item) => item !== value) : [...current.dietary_restrictions, value] }));

  const saveAccount = async (event) => {
    event.preventDefault(); setSavingAccount(true);
    try {
      const data = await readApiJson(await fetch('/api/account', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id, full_name: form.full_name, email: form.email, current_password: form.current_password, new_password: form.new_password, confirm_new_password: form.confirm_new_password }) }), 'Could not save account settings.');
      onUserUpdate({ id: data.id, firstName: data.first_name, lastName: data.last_name, email: data.email });
      setForm((current) => ({ ...current, current_password: '', new_password: '', confirm_new_password: '' }));
      setToast({ type: 'success', message: 'Account settings saved.' });
    } catch (error) { setToast({ type: 'error', message: error.message || 'Could not save account settings.' }); }
    finally { setSavingAccount(false); }
  };

  const saveHealth = async (event) => {
    event.preventDefault(); setSavingHealth(true);
    try {
      await readApiJson(await fetch('/api/profile', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id, age: Number(form.age), sex: form.sex, height_cm: Number(form.height_cm), weight_kg: Number(form.weight_kg), activity_level: form.activity_level, health_goal: form.health_goal, dietary_restrictions: form.dietary_restrictions }) }), 'Could not save health profile.');
      setToast({ type: 'success', message: 'Health profile saved. Recommendations will use your updated preferences.' });
    } catch (error) { setToast({ type: 'error', message: error.message || 'Could not save health profile.' }); }
    finally { setSavingHealth(false); }
  };

  if (loading) return <main className="diary-content"><div className="assessment-state"><p>Loading your profile...</p></div></main>;
  return <main className="diary-content profile-content"><header><h1>Profile</h1><p>Manage your account, health information, and dietary preferences.</p></header><div className="profile-page-grid"><form className="profile-panel" onSubmit={saveAccount}><h2>Account settings</h2><p>You can update your name or email anytime. Current password is only needed to set a new password.</p><label>Full name<input name="full_name" value={form.full_name} onChange={setField} required /></label><label>Email<input name="email" type="email" value={form.email} onChange={setField} required /></label><label>Current password<input name="current_password" type="password" placeholder="Only needed to set a new password" value={form.current_password} onChange={setField} /></label><label>New password<input name="new_password" type="password" placeholder="Leave blank to keep current" value={form.new_password} onChange={setField} /></label><label>Confirm new password<input name="confirm_new_password" type="password" value={form.confirm_new_password} onChange={setField} /></label><button disabled={savingAccount}>{savingAccount ? 'Saving account...' : 'Save account'}</button></form><form className="profile-panel" onSubmit={saveHealth}><h2>Health profile</h2><p>Used for assessments and meal filters.</p><label>Age<input name="age" type="number" min="1" max="120" value={form.age} onChange={setField} required /></label><label>Sex<select name="sex" value={form.sex} onChange={setField}><option>Female</option><option>Male</option></select></label><div className="profile-panel-grid"><label>Height (cm)<input name="height_cm" type="number" min="1" value={form.height_cm} onChange={setField} required /></label><label>Weight (kg)<input name="weight_kg" type="number" min="1" step="0.1" value={form.weight_kg} onChange={setField} required /></label></div><label>Activity level<select name="activity_level" value={form.activity_level} onChange={setField}><option>Sedentary</option><option>Lightly active</option><option>Moderately active</option><option>Very active</option></select></label><label>Health goal<input name="health_goal" value={form.health_goal} onChange={setField} placeholder="e.g. Improve energy" /></label><fieldset className="restrictions-fieldset"><legend>Dietary restrictions</legend><div className="restriction-options">{restrictions.map((restriction) => <label className="restriction-chip" key={restriction}><input type="checkbox" checked={form.dietary_restrictions.includes(restriction)} onChange={() => toggleRestriction(restriction)} /><span>{restriction}</span></label>)}</div></fieldset><button disabled={savingHealth}>{savingHealth ? 'Saving health profile...' : 'Save health profile'}</button></form></div></main>;
};
