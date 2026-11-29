import React from 'react';
import AuthScreen from './components/AuthScreen';
import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

const RootApp: React.FC = () => {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <AuthScreen />;

  const view = new URLSearchParams(window.location.search).get('view');
  return view === 'history' ? <History /> : <Dashboard />;
};

const App: React.FC = () => (
  <ToastProvider>
    <AuthProvider>
      <ErrorBoundary>
        <RootApp />
      </ErrorBoundary>
    </AuthProvider>
  </ToastProvider>
);

export default App;
