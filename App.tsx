

import React, { useState, Suspense, lazy } from 'react';
import Sidebar from './components/Sidebar';
import Footer from './components/Footer';
import Login from './components/Auth/Login';
import Register from './components/Auth/Register';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortfolioProvider, usePortfolio } from './context/PortfolioContext';
import { ThemeProvider } from './context/ThemeContext';
import { Loader2 } from 'lucide-react';

// Lazy load view components for code splitting
const DashboardView = lazy(() => import('./components/DashboardView'));
const NetWorthView = lazy(() => import('./components/NetWorthView'));
const PortfolioView = lazy(() => import('./components/PortfolioView'));
const AnalyticsView = lazy(() => import('./components/AnalyticsView'));
const DividendsView = lazy(() => import('./components/DividendsView'));
const ResearchView = lazy(() => import('./components/ResearchView'));
const GoalsView = lazy(() => import('./components/GoalsView'));
const TaxHarvestingView = lazy(() => import('./components/TaxHarvestingView'));
const DividendCalendarView = lazy(() => import('./components/DividendCalendarView'));
const RebalancingView = lazy(() => import('./components/RebalancingView'));
const RiskAnalysisView = lazy(() => import('./components/RiskAnalysisView'));
const AIInsightsView = lazy(() => import('./components/AIInsightsView'));
const SocialView = lazy(() => import('./components/SocialView'));
const AlertsView = lazy(() => import('./components/AlertsView'));
const OptimizerView = lazy(() => import('./components/OptimizerView'));
const CommunityView = lazy(() => import('./components/CommunityView'));
const SettingsView = lazy(() => import('./components/SettingsView'));
const AdminView = lazy(() => import('./components/AdminView'));
const KnowledgeBaseView = lazy(() => import('./components/KnowledgeBaseView'));
const AchievementsView = lazy(() => import('./components/AchievementsView'));
const AchievementNotification = lazy(() => import('./components/AchievementNotification'));
const AIAssistant = lazy(() => import('./components/AIAssistant'));

import AddAssetModal from './components/AddAssetModal';

const AuthenticatedApp: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [authView, setAuthView] = useState<'login' | 'register'>('login');

  // Access Portfolio Context for view state and modal
  const { activeView, newAchievements, dismissAchievement, isAddAssetModalOpen, closeAddAssetModal, preSelectedAssetTicker } = usePortfolio();

  if (!isAuthenticated) {
    return authView === 'login'
      ? <Login onRegisterClick={() => setAuthView('register')} />
      : <Register onLoginClick={() => setAuthView('login')} />;
  }

  return (
    <div className="flex h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans overflow-hidden transition-colors duration-300">
      <Sidebar />

      {/* Main Content Area */}
      <main className="flex-1 ml-0 md:ml-64 h-full overflow-y-auto scrollbar-thin scrollbar-thumb-slate-300 dark:scrollbar-thumb-slate-700 scrollbar-track-transparent relative flex flex-col">
        <div className="flex-1 p-4 md:p-8 pb-0">
          <Suspense fallback={<div className="flex items-center justify-center h-screen"><div className="text-white">Loading...</div></div>}>
            {(() => {
              switch (activeView) {
                case 'dashboard': return <DashboardView />;
                case 'networth': return <NetWorthView />;
                case 'holdings': return <PortfolioView />;
                case 'analytics': return <AnalyticsView />;
                case 'dividends': return <DividendsView />;
                case 'dividend-calendar': return <DividendCalendarView />;
                case 'research': return <ResearchView />;
                case 'tax-harvest': return <TaxHarvestingView />;
                case 'rebalance': return <RebalancingView />;
                case 'risk-analysis': return <RiskAnalysisView />;
                case 'ai-insights': return <AIInsightsView />;
                case 'social': return <SocialView />;
                case 'alerts': return <AlertsView />;
                case 'optimizer': return <OptimizerView />;
                case 'goals': return <GoalsView />;
                case 'achievements': return <AchievementsView />;
                case 'community': return <CommunityView />;
                case 'settings': return <SettingsView />;
                case 'admin': return <AdminView />;
                case 'knowledge-base': return <KnowledgeBaseView />;
                default: return <DashboardView />;
              }
            })()}
          </Suspense>
        </div>

        <Footer />
      </main>

      {/* Global Overlay Components */}
      <Suspense fallback={null}>
        <AIAssistant />
        {/* Achievement Notifications */}
        {newAchievements && newAchievements.map((achievement) => (
          <AchievementNotification
            key={achievement.id}
            achievement={achievement}
            onClose={() => dismissAchievement(achievement.id)}
          />
        ))}
      </Suspense>
      {/* Add Asset Modal */}
      <AddAssetModal
        isOpen={isAddAssetModalOpen}
        onClose={closeAddAssetModal}
        preSelectedTicker={preSelectedAssetTicker || undefined}
      />
    </div>
  );
}

const App: React.FC = () => {
  return (
    <AuthProvider>
      <PortfolioProvider>
        <ThemeProvider>
          <AuthenticatedApp />
        </ThemeProvider>
      </PortfolioProvider>
    </AuthProvider>
  );
};

export default App;
