import React, { useState } from 'react';
import { AuthCard } from './components/AuthCard';
import { DashboardPreview } from './components/DashboardPreview';
import { Toast } from './components/Toast';
import { HealthProfileForm } from './components/HealthProfileForm';
import { FoodDiary } from './components/FoodDiary';
import { AppSidebar } from './components/AppSidebar';
import { LabResults } from './components/LabResults';
import { Assessment } from './components/Assessment';
import { Profile } from './components/Profile';
import { MealPlan } from './components/MealPlan';
import { LandingPage } from './components/LandingPage';
import { Progress } from './components/Progress';

export function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const storedUser = localStorage.getItem('nutriscan_current_user');
      return storedUser ? JSON.parse(storedUser) : null;
    } catch {
      localStorage.removeItem('nutriscan_current_user');
      return null;
    }
  });
  const [needsProfile, setNeedsProfile] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [authView, setAuthView] = useState(null);
  const [toast, setToast] = useState(null);

  const handleLogout = () => {
    localStorage.removeItem('nutriscan_current_user');
    setCurrentUser(null);
    setNeedsProfile(false);
    setActiveView('dashboard');
    setToast({
      type: 'info',
      message: 'You have been logged out successfully.'
    });
  };

  const handleUserUpdate = (user) => {
    localStorage.setItem('nutriscan_current_user', JSON.stringify(user));
    setCurrentUser(user);
  };

  return (
    <div className="app-wrapper">
      <div className="bg-glow-1"></div>
      <div className="bg-glow-2"></div>

      {currentUser && needsProfile ? (
        <HealthProfileForm
          user={currentUser}
          onComplete={() => {
            setNeedsProfile(false);
            setActiveView('diary');
            setToast({ type: 'success', message: 'Health profile saved successfully!' });
          }}
          setToast={setToast}
        />
      ) : currentUser ? (
        <div className="diary-layout">
          <AppSidebar user={currentUser} activeView={activeView} onNavigate={setActiveView} onLogout={handleLogout} />
          {activeView === 'diary' ? <FoodDiary user={currentUser} setToast={setToast} /> : activeView === 'labs' ? <LabResults user={currentUser} setToast={setToast} /> : activeView === 'assessment' ? <Assessment user={currentUser} /> : activeView === 'meal-plan' ? <MealPlan user={currentUser} /> : activeView === 'progress' ? <Progress user={currentUser} /> : activeView === 'profile' ? <Profile user={currentUser} setToast={setToast} onUserUpdate={handleUserUpdate} /> : <DashboardPreview user={currentUser} onNavigate={setActiveView} />}
        </div>
      ) : authView ? (
        <AuthCard
          initialTab={authView}
          onBack={() => setAuthView(null)}
          onAuthSuccess={(user, isNewUser = false) => {
            localStorage.setItem('nutriscan_current_user', JSON.stringify(user));
            setCurrentUser(user);
            setNeedsProfile(isNewUser);
            setActiveView('dashboard');
          }}
          setToast={setToast}
        />
      ) : (
        <LandingPage onRegister={() => setAuthView('signup')} onLogin={() => setAuthView('login')} />
      )}

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
