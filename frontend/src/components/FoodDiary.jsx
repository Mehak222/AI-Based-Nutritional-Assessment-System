import React, { useCallback, useEffect, useState } from 'react';
import { readApiJson } from '../utils/api';

const today = () => new Date().toLocaleDateString('en-CA');

export const FoodDiary = ({ user, setToast }) => {
  const [entryDate, setEntryDate] = useState(today());
  const [entries, setEntries] = useState([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ meal: 'Breakfast', food: '', portion_grams: '100' });
  const [suggestions, setSuggestions] = useState([]);

  const loadEntries = useCallback(async () => {
    setLoadingEntries(true);
    try {
      const data = await readApiJson(await fetch(`/api/diary/${user.id}?entry_date=${entryDate}`), 'Could not load diary entries.');
      setEntries(data);
    } catch (error) { setToast({ type: 'error', message: error.message || 'Could not load diary entries.' }); }
    finally { setLoadingEntries(false); }
  }, [entryDate, setToast, user.id]);

  useEffect(() => { loadEntries(); }, [loadEntries]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
    if (name === 'food') {
      if (value.trim().length < 2) return setSuggestions([]);
      fetch(`/api/foods/search?q=${encodeURIComponent(value)}`).then((response) => response.ok ? readApiJson(response) : []).then((data) => setSuggestions(data || [])).catch(() => setSuggestions([]));
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault(); setSaving(true);
    try {
      const data = await readApiJson(await fetch('/api/diary', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id, entry_date: entryDate, meal: form.meal, food: form.food.trim(), portion_grams: Number(form.portion_grams) }) }), 'Could not add this food to the diary.');
      setEntries((current) => [data, ...current]); setForm((current) => ({ ...current, food: '', portion_grams: '100' })); setSuggestions([]); setToast({ type: 'success', message: 'Meal added to your diary.' });
    } catch (error) { setToast({ type: 'error', message: error.message || 'Could not add this food to the diary.' }); }
    finally { setSaving(false); }
  };

  return <main className="diary-content"><header><h1>Food diary</h1><p>Search foods and log portions — nutrients computed automatically.</p></header><div className="diary-panels"><section className="diary-panel"><h2>Log meal</h2><form onSubmit={handleSubmit}><label>Date<input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} required /></label><label>Meal<select name="meal" value={form.meal} onChange={handleChange}><option>Breakfast</option><option>Lunch</option><option>Dinner</option><option>Snack</option></select></label><label className="food-search-label">Search food<input name="food" autoComplete="off" placeholder="Type to search — dal, palak, chawal, paneer..." value={form.food} onChange={handleChange} required />{suggestions.length > 0 && <ul className="food-suggestions">{suggestions.map((food) => <li key={food.id}><button type="button" onClick={() => { setForm((current) => ({ ...current, food: food.name })); setSuggestions([]); }}><strong>{food.name}</strong><span>{food.source} · {food.energy_kcal} kcal · {food.protein_g} g protein</span></button></li>)}</ul>}</label><label>Portion (grams)<input name="portion_grams" type="number" min="1" step="0.1" value={form.portion_grams} onChange={handleChange} required /></label><button type="submit" disabled={saving}>{saving ? 'Adding...' : 'Add to diary'}</button></form></section><section className="diary-panel diary-entries"><h2>Entries on {entryDate}</h2>{loadingEntries ? <p>Loading entries...</p> : entries.length === 0 ? <p>No meals logged this day.</p> : <ul>{entries.map((entry) => <li key={entry.id}><strong>{entry.food} · {entry.portion_grams} g</strong><span>{entry.meal}</span></li>)}</ul>}</section></div></main>;
};
