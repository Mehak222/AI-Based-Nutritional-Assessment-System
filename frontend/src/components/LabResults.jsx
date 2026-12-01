import React, { useEffect, useState } from 'react';
import { readApiJson } from '../utils/api';

const emptyResults = { hemoglobin: '', vitamin_d: '', ferritin: '', vitamin_b12: '', calcium: '' };

export const LabResults = ({ user, setToast }) => {
  const [form, setForm] = useState(emptyResults);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/labs/${user.id}`)
      .then((response) => readApiJson(response, 'Could not load lab results.'))
      .then((data) => data && setForm({
        hemoglobin: data.hemoglobin ?? '', vitamin_d: data.vitamin_d ?? '', ferritin: data.ferritin ?? '',
        vitamin_b12: data.vitamin_b12 ?? '', calcium: data.calcium ?? ''
      }))
      .catch(() => {});
  }, [user.id]);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await readApiJson(await fetch('/api/labs', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user.id, ...Object.fromEntries(Object.entries(form).map(([key, value]) => [key, value === '' ? null : Number(value)])) })
      }), 'Could not save lab results.');
      setToast({ type: 'success', message: 'Lab results saved.' });
    } catch (error) {
      setToast({ type: 'error', message: error.message || 'Could not save lab results.' });
    } finally { setSaving(false); }
  };

  const fields = [
    ['hemoglobin', 'Hemoglobin (g/dL)', 'e.g. 13.5'],
    ['vitamin_d', 'Serum Vitamin D (ng/mL)', 'e.g. 30'],
    ['ferritin', 'Ferritin (ng/mL)', 'e.g. 50'],
    ['vitamin_b12', 'Vitamin B12 (pg/mL)', 'e.g. 300'],
    ['calcium', 'Calcium (mg/dL)', 'e.g. 9.2']
  ];

  useEffect(() => {
    const inputs = document.querySelectorAll('.labs-panel input');
    fields.forEach(([, , placeholder], index) => {
      if (inputs[index]) inputs[index].placeholder = placeholder;
    });
  }, []);

  return <main className="diary-content"><header><h1>Lab results</h1></header><section className="diary-panel labs-panel"><p>Optional — improves iron & vitamin D confidence after ML prediction.</p><form onSubmit={submit}><div className="labs-grid">{fields.map(([key, label]) => <label key={key}>{label}<input type="number" step="any" min="0" value={form[key]} onChange={(event) => setForm((current) => ({ ...current, [key]: event.target.value }))} /></label>)}</div><button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save labs'}</button></form></section></main>;
};
