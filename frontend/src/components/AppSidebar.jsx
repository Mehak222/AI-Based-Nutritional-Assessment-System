import React from 'react';
import { BookOpen, ClipboardCheck, FlaskConical, LayoutDashboard, LogOut, TrendingUp, UserRound, Utensils } from 'lucide-react';

export const AppSidebar = ({ user, activeView, onNavigate, onLogout }) => (
  <aside className="diary-sidebar">
    <div>
      <div className="diary-brand"><BookOpen size={20} /> NutriScan</div>
      <p className="diary-user">{user.firstName} {user.lastName}</p>
      <nav>
        <button className={activeView === 'dashboard' ? 'active' : ''} onClick={() => onNavigate('dashboard')}><LayoutDashboard size={16} /> Dashboard</button>
        <button className={activeView === 'diary' ? 'active' : ''} onClick={() => onNavigate('diary')}><BookOpen size={16} /> Food diary</button>
        <button className={activeView === 'labs' ? 'active' : ''} onClick={() => onNavigate('labs')}><FlaskConical size={16} /> Lab results</button>
        <button className={activeView === 'assessment' ? 'active' : ''} onClick={() => onNavigate('assessment')}><ClipboardCheck size={16} /> Assessment</button>
        <button className={activeView === 'meal-plan' ? 'active' : ''} onClick={() => onNavigate('meal-plan')}><Utensils size={16} /> Meal plan</button>
        <button className={activeView === 'progress' ? 'active' : ''} onClick={() => onNavigate('progress')}><TrendingUp size={16} /> Progress</button>
        <button className={activeView === 'profile' ? 'active' : ''} onClick={() => onNavigate('profile')}><UserRound size={16} /> Profile</button>
      </nav>
    </div>
    <button className="sign-out" onClick={onLogout}><LogOut size={16} /> Sign out</button>
  </aside>
);
