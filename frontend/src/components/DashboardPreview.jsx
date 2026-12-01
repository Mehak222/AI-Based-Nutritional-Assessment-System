import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, CalendarDays, ClipboardCheck, HeartPulse, Utensils } from 'lucide-react';
import { readApiJson } from '../utils/api';

const intakeWidth = (percentage) => `${Math.min(Math.max(percentage, 0), 100)}%`;

export const DashboardPreview = ({ user, onNavigate }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const loadDashboard = useCallback(async () => {
    try {
      setError('');
      setData(await readApiJson(await fetch(`/api/dashboard/${user.id}`), 'Could not load your dashboard.'));
    } catch (requestError) {
      setError(requestError.message || 'Could not load your dashboard.');
    }
  }, [user.id]);
  useEffect(() => { loadDashboard(); }, [loadDashboard]);

  if (!data && !error) return <main className="diary-content dashboard-content"><div className="assessment-state"><h1>Loading your dashboard</h1></div></main>;
  if (error) return <main className="diary-content dashboard-content"><div className="assessment-state error-state"><h1>Dashboard unavailable</h1><p>{error}</p><button onClick={loadDashboard}>Try again</button></div></main>;
  const assessment = data.latest_assessment;
  return <main className="diary-content dashboard-content">
    <header><p className="page-kicker">YOUR NUTRITION WORKSPACE</p><h1>Good to see you, {user.firstName}.</h1><p>Use your diary, assessment, and plan together to build consistent nutrition habits.</p></header>
    <section className="dashboard-stat-grid">
      <article className="dashboard-stat-card"><span className="dashboard-stat-icon"><CalendarDays size={19} /></span><p>Diary consistency</p><strong>{data.days_logged} <small>/ 7 days</small></strong><button onClick={() => onNavigate('diary')}>Log a meal <ArrowRight size={14} /></button></article>
      <article className="dashboard-stat-card featured"><span className="dashboard-stat-icon"><HeartPulse size={19} /></span><p>Latest wellness score</p><strong>{assessment ? `${assessment.wellness_score}%` : '—'}</strong><small>{assessment ? 'From your latest assessment' : 'Run an assessment to see this'}</small></article>
      <article className="dashboard-stat-card"><span className="dashboard-stat-icon"><ClipboardCheck size={19} /></span><p>Next best step</p><strong className="dashboard-action-copy">{assessment ? 'Review your risks' : 'Assess your intake'}</strong><button onClick={() => onNavigate(assessment ? 'assessment' : 'diary')}>{assessment ? 'Open assessment' : 'Open diary'} <ArrowRight size={14} /></button></article>
    </section>
    {assessment ? <section className="dashboard-panel intake-panel"><div className="panel-heading"><div><h2>Average intake vs. target</h2><p>Average per logged day from your latest 7-day assessment window.</p></div><button className="text-action" onClick={() => onNavigate('assessment')}>View assessment <ArrowRight size={14} /></button></div><div className="intake-list">{data.intake.map((item) => <div className="intake-row" key={item.name}><span>{item.name}</span><div className="intake-track"><i style={{ width: intakeWidth(item.percentage) }} /></div><strong>{item.percentage}%</strong></div>)}</div></section> : <section className="dashboard-panel dashboard-empty"><Utensils size={23} /><h2>Your first insight is a few meals away</h2><p>Log meals across at least three days, then run an assessment to see real intake and wellness data.</p><button onClick={() => onNavigate('diary')}>Start food diary</button></section>}
    {assessment && <section className="dashboard-panel risk-overview"><div className="panel-heading"><div><h2>Priority nutrient risks</h2><p>The highest current model risk estimates.</p></div><button className="text-action" onClick={() => onNavigate('meal-plan')}>Open meal plan <ArrowRight size={14} /></button></div><div className="dashboard-risk-list">{data.risks.map((risk) => <article key={risk.nutrient}><div><h3>{risk.name}</h3><p>{risk.reason}</p></div><span className={`risk-badge ${risk.level.toLowerCase()}`}>{risk.percentage}%</span></article>)}</div></section>}
  </main>;
};
