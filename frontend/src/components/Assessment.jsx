import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { readApiJson } from '../utils/api';

export const Assessment = ({ user }) => {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAssessment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch('/api/assess', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ user_id: user.id }) });
      setResult(await readApiJson(response, 'Could not generate your assessment.'));
    } catch (requestError) {
      setError(requestError.message || 'Could not generate your assessment.');
    } finally {
      setLoading(false);
    }
  }, [user.id]);

  useEffect(() => { loadAssessment(); }, [loadAssessment]);
  if (loading) return <main className="diary-content assessment-content"><div className="assessment-state"><RefreshCw className="assessment-spinner" size={30} /><h1>Preparing your assessment</h1><p>Analyzing your recent food diary entries.</p></div></main>;
  if (error) return <main className="diary-content assessment-content"><div className="assessment-state error-state"><AlertCircle size={32} /><h1>Assessment unavailable</h1><p>{error}</p><button onClick={loadAssessment}>Try again</button></div></main>;
  if (result.status === 'insufficient_data') return <main className="diary-content assessment-content"><header><h1>Assessment</h1><p>Based on your last 7 days of food diary data.</p></header><div className="assessment-state"><AlertCircle size={32} /><h2>Not enough food diary data yet</h2><p>{result.message}</p><span className="days-pill">{result.days_analyzed} / 7 days analyzed · minimum 3 required</span><button onClick={loadAssessment}>Check again</button></div></main>;

  const riskRank = { HIGH: 0, MODERATE: 1, LOW: 2 };
  const orderedRisks = [...result.risks].sort((left, right) => riskRank[left.level] - riskRank[right.level] || right.probability - left.probability);
  const recommendationRisks = orderedRisks.filter((risk) => risk.probability >= 0.45);

  return <main className="diary-content assessment-content"><header><h1>Assessment</h1><p>Based on your last 7 days of food diary data.</p></header><div className="assessment-summary"><div><span className="summary-label">Days analyzed</span><strong>{result.days_analyzed} / {result.window_days}</strong></div><div><span className="summary-label">Wellness score</span><strong>{result.wellness_score}%</strong><small>Application-level wellness indicator</small></div><button className="assessment-refresh" onClick={loadAssessment}><RefreshCw size={15} /> Refresh</button></div><div className="assessment-results-grid"><section className="assessment-risks"><div className="assessment-section-heading"><h2>Deficiency risks</h2><p>Ordered by risk level, then probability.</p></div><div className="risk-list">{orderedRisks.map((risk) => <article className="risk-card" key={risk.nutrient}><div className="risk-title"><div><h3>{risk.name}</h3><span className={risk.low_intake ? 'intake-tag' : 'intake-tag neutral'}>{risk.reason}</span></div><span className={`risk-badge ${risk.level.toLowerCase()}`}>{risk.percentage}% {risk.level}</span></div><div className="risk-track" aria-label={`${risk.name} risk: ${risk.percentage}%`}><span className={`risk-fill ${risk.level.toLowerCase()}`} style={{ width: `${risk.percentage}%` }} /></div>{risk.lab_adjusted && <p className="lab-note"><CheckCircle2 size={14} /> Lab result considered after model prediction</p>}</article>)}</div></section><section className="recommended-foods-panel"><div className="assessment-section-heading"><h2>Recommended foods</h2><p>{result.recommendation_note || 'Foods filtered according to your dietary preferences.'}</p>{result.dietary_preferences?.length > 0 && <span className="preference-summary">{result.dietary_preferences.join(' · ')}</span>}</div>{recommendationRisks.length === 0 ? <div className="recommendation-group"><p>No recommendation-eligible nutrient risks were detected.</p></div> : recommendationRisks.map((risk) => <article className="recommendation-group" key={risk.nutrient}><h3>{risk.name}</h3>{risk.recommended_foods.length > 0 ? <><ul>{risk.recommended_foods.map((food) => <li key={food.name}><span>{food.name}</span><small>{food.nutrient_value}</small></li>)}</ul>{risk.recommendation_source === 'compatible_fallback' && <p>Shown from compatible plant-based catalog alternatives after strict tags returned no result.</p>}</> : <p>The current catalog has no verified compatible source of this nutrient for your saved dietary preferences.</p>}</article>)}</section></div>{result.unmatched_foods.length > 0 && <p className="assessment-warning">Some older diary foods could not be matched to the current catalog: {result.unmatched_foods.join(', ')}.</p>}</main>;
};
