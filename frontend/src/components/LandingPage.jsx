import React from 'react';
import { Activity, ArrowRight, ClipboardCheck, FlaskConical, Leaf, LineChart, Sparkles, Utensils } from 'lucide-react';

export const LandingPage = ({ onRegister, onLogin }) => (
  <main className="landing-page">
    <header className="landing-nav">
      <div className="landing-brand"><Activity size={22} /><span>NutriScan</span></div>
      <div className="landing-nav-actions"><button className="landing-login" onClick={onLogin}>Login</button><button className="landing-nav-cta" onClick={onRegister}>Get started</button></div>
    </header>
    <section className="landing-hero">
      <div className="landing-hero-copy"><p className="landing-eyebrow"><Sparkles size={14} /> PERSONALIZED NUTRITION, MADE PRACTICAL</p><h1>Know what your body needs. <em>Eat with confidence.</em></h1><p>NutriScan turns the meals you log into understandable nutrient insights, thoughtful food recommendations, and a plan you can actually follow.</p><div className="landing-actions"><button className="landing-primary" onClick={onRegister}>Get started <ArrowRight size={18} /></button><button className="landing-secondary" onClick={onLogin}>I already have an account</button></div></div>
      <aside className="landing-visual" aria-label="NutriScan insight preview"><div className="landing-visual-top"><span>THIS WEEK</span><strong>Nutrition snapshot</strong></div><div className="landing-score"><span>Wellness score</span><strong>Built from your real diary</strong><i /></div><div className="landing-mini-list"><span><Leaf size={16} /> Log meals</span><span><ClipboardCheck size={16} /> Understand risks</span><span><Utensils size={16} /> Follow your plan</span></div></aside>
    </section>
    <section className="landing-flow"><div><p className="landing-eyebrow">HOW IT WORKS</p><h2>A clearer path from meals to better choices.</h2></div><ol>{[['01', 'Log your meals'], ['02', 'Get your assessment'], ['03', 'Understand nutrient risks'], ['04', 'Discover suitable foods'], ['05', 'Follow a 7-day plan'], ['06', 'Track progress']].map(([number, title]) => <li key={number}><span>{number}</span>{title}</li>)}</ol></section>
    <section className="landing-features" aria-label="NutriScan features"><article><span className="landing-feature-icon"><ClipboardCheck size={21} /></span><h2>Nutrition assessment</h2><p>See nutrient-risk estimates based on your actual logged intake and optional lab results.</p></article><article><span className="landing-feature-icon"><Leaf size={21} /></span><h2>Food recommendations</h2><p>Explore foods selected for your focus nutrients and filtered to your dietary needs.</p></article><article><span className="landing-feature-icon"><Utensils size={21} /></span><h2>7-day meal plan</h2><p>Turn your current focus nutrients into realistic, varied meal ideas.</p></article><article><span className="landing-feature-icon"><LineChart size={21} /></span><h2>Progress tracking</h2><p>Review your real assessment history and watch risk patterns change over time.</p></article><article><span className="landing-feature-icon"><FlaskConical size={21} /></span><h2>Lab-aware insights</h2><p>Add optional lab values to give your assessment more relevant context.</p></article></section>
    <section className="landing-final-cta"><div><p className="landing-eyebrow">READY WHEN YOU ARE</p><h2>Make your next meal more informed.</h2><p>Create your profile, log what you eat, and let NutriScan organize the picture.</p></div><button className="landing-primary" onClick={onRegister}>Create your account <ArrowRight size={18} /></button></section>
  </main>
);
