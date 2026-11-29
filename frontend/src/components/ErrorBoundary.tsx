import React, { ReactNode } from 'react';
import { RotateCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className="center-screen">
        <div className="panel card-narrow" role="alert">
          <h1>Something went wrong</h1>
          <p>The page hit an unexpected error. Reloading usually fixes it. Your saved results are not affected.</p>
          <div className="card-actions">
            <button type="button" onClick={this.handleReload} className="btn btn-primary">
              <RotateCw size={15} aria-hidden="true" />
              Reload
            </button>
            <a href="/" className="btn btn-secondary">
              Go to dashboard
            </a>
          </div>
        </div>
      </main>
    );
  }
}

export default ErrorBoundary;
