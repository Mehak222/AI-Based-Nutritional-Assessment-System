import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, TrendingDown } from 'lucide-react';
import { readApiJson } from '../utils/api';

export const Progress = ({ user }) => {
  const [history, setHistory] = useState(null);
  const [error, setError] = useState('');

  const loadProgress = useCallback(async () => {
    try {
      setError('');
      setHistory(await readApiJson(await fetch(`/api/progress/${user.id}`), 'Could not load your progress.'));
    } catch (requestError) {
      setError(requestError.message || 'Could not load your progress.');
    }
  }, [user.id]);

  useEffect(() => { loadProgress(); }, [loadProgress]);
  if (error) return <main className="diary-content progress-content"><div className="assessment-state error-state"><AlertCircle size={30} /><h1>Progress unavailable</h1><p>{error}</p><button onClick={loadProgress}>Try again</button></div></main>;
  if (!history) return <main className="diary-content progress-content"><div className="assessment-state"><h1>Loading progress</h1></div></main>;
  if (history.history.length === 0) return <main className="diary-content progress-content"><header><h1>Progress</h1><p>See how your wellness score and nutrient risks change over time.</p></header><div className="assessment-state"><TrendingDown size={30} /><h2>Your progress will appear here</h2><p>Run your first assessment after logging at least three diary days to start building your history.</p></div></main>;

  const newestFirst = [...history.history].reverse();
  const maxRisk = Math.max(...history.history.map((item) => item.average_risk), 1);
  return <main className="diary-content progress-content"><header><h1>Progress</h1><p>Weekly summaries from your real assessment history. Lower average risk is better.</p></header><div className="progress-grid"><section className="progress-card"><div className="progress-card-heading"><div><h2>Average risk trend</h2><p>One bar per calendar week; multiple assessments are averaged together.</p></div><TrendingDown size={20} /></div><div className="risk-chart" aria-label="Weekly average assessment risk history">{history.history.map((item) => <div className="risk-column" key={item.week_start}><span className="risk-value">{item.average_risk}%</span><span className="risk-bar" style={{ height: `${Math.max(10, (item.average_risk / maxRisk) * 150)}px` }} /><small>{item.week}</small></div>)}</div></section><section className="progress-card"><h2>Weekly assessment history</h2><div className="progress-history">{newestFirst.map((item) => <article key={item.week_start}><div><strong>{item.week}</strong><span>Week of {item.week_start} · Wellness score {item.wellness_score}%</span></div><p>{item.highest_risks.length ? item.highest_risks.map((risk) => `${risk.name} ${risk.percentage}%`).join(' · ') : 'No risk data available'}</p></article>)}</div></section></div></main>;
};
