import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { readApiJson } from '../utils/api';

// Meal-plan serving sizes are currently provided by the updated local API.
// A direct URL prevents an already-running Vite proxy from forwarding this
// request to the stale port-8001 backend.
const MEAL_PLAN_API = 'http://127.0.0.1:8002/api/meal-plan';

const portionForLegacyFood = (name = '') => {
  const text = name.toLowerCase();
  if (/(turmeric|cumin|pepper|coriander|cinnamon|chilli|mace|omum|ajwain|cardamom|clove|parsley)/.test(text)) return 5;
  if (/(oil|ghee|butter)/.test(text)) return 10;
  if (/(seed|sesame|gingelly|poppy|flax|niger|garden cress)/.test(text)) return 15;
  if (/(nut|almond|cashew|walnut|pistachio|peanut)/.test(text)) return 30;
  if (/(milk|lassi)/.test(text)) return 250;
  if (/(yogurt|yoghurt|curd)/.test(text)) return 200;
  if (/(cheese|paneer)/.test(text)) return 75;
  if (/(rice|khichdi|porridge|oatmeal)/.test(text) && !/flour/.test(text)) return 150;
  if (/(dal|lentil|chickpea|bean|pea|soy|gram|legume)/.test(text)) return 150;
  if (/(flour|atta|semolina|millet|maize|jowar)/.test(text)) return 60;
  if (/(chicken|fish|prawn|shrimp|meat|beef|mutton|egg)/.test(text)) return 100;
  if (/(leaf|leaves|spinach|vegetable|carrot|broccoli|tomato|cabbage|pumpkin)/.test(text)) return 100;
  if (/(banana|apple|orange|mango|guava|papaya|grape|fruit|raisins|dates)/.test(text)) return 150;
  return 100;
};

const displayedPortion = (food) => {
  const supplied = Number(food.portion_grams);
  return Number.isFinite(supplied) && supplied > 0 ? supplied : portionForLegacyFood(food.name);
};

export const MealPlan = ({ user }) => {
  const [result, setResult] = useState(null);
  const [activeDay, setActiveDay] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const generate = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const response = await fetch(MEAL_PLAN_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id }) });
      setResult(await readApiJson(response, 'Could not generate your meal plan.'));
      setActiveDay(0);
    } catch (requestError) { setError(requestError.message || 'Could not generate your meal plan.'); }
    finally { setLoading(false); }
  }, [user.id]);

  useEffect(() => { generate(); }, [generate]);

  if (loading) return <main className="diary-content meal-plan-content"><div className="assessment-state"><RefreshCw className="assessment-spinner" size={30} /><h1>Generating your meal plan</h1><p>Finding foods that support your assessment focus nutrients.</p></div></main>;
  if (error) return <main className="diary-content meal-plan-content"><div className="assessment-state error-state"><AlertCircle size={32} /><h1>Meal plan unavailable</h1><p>{error}</p><button onClick={generate}>Try again</button></div></main>;
  if (result.status === 'insufficient_data') return <main className="diary-content meal-plan-content"><header><h1>7-day meal plan</h1></header><div className="assessment-state"><AlertCircle size={32} /><h2>Not enough food diary data yet</h2><p>{result.message}</p></div></main>;
  if (result.status === 'no_focus_nutrients') return <main className="diary-content meal-plan-content"><header><h1>7-day meal plan</h1></header><div className="assessment-state"><h2>No focus nutrients at or above 45%</h2><p>{result.message}</p></div></main>;

  const day = result.plan[activeDay];
  return <main className="diary-content meal-plan-content"><header className="meal-plan-header"><div><h1>7-day meal plan</h1><p>Rule-based plan targeting nutrients with risk at or above 45%.</p></div><button className="assessment-refresh" onClick={generate}><RefreshCw size={15} /> Regenerate plan</button></header><p className="meal-focus"><strong>Focus:</strong> {result.focus_nutrients.join(', ')}{result.dietary_preferences?.length > 0 && <> · <strong>Diet:</strong> {result.dietary_preferences.join(', ')}</>}</p><p className="meal-filter-note">{result.recommendation_note}</p><nav className="meal-day-tabs">{result.plan.map((item, index) => <button key={item.day} className={index === activeDay ? 'active' : ''} onClick={() => setActiveDay(index)}>{item.day.slice(0, 3)}</button>)}</nav><section className="meal-day-card"><h2>{day.day}</h2>{day.meals.map((meal) => <article className="meal-row" key={meal.meal}><h3>{meal.meal.toLowerCase()}</h3><p className="meal-foods">{meal.foods.map((food) => `${food.display_name || food.name.split(',')[0]} (${displayedPortion(food)} g)`).join(' + ')}</p><p>Targets: {meal.targets.join(', ')}.</p></article>)}</section></main>;
};
