import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("ErrorBoundary caught an error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: '2rem', textAlign: 'center', background: 'var(--bg-color)', color: 'var(--text-main)', minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-body)' }}>
          <h2 style={{ color: 'var(--danger)', marginBottom: '1rem', fontFamily: 'var(--font-heading)' }}>Something went wrong</h2>
          <p className="text-muted" style={{ marginBottom: '1.5rem', maxWidth: '500px', fontSize: '0.9rem' }}>
            An unexpected error occurred in this view. Don't worry, your data is safe.
          </p>
          <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--surface-border)', padding: '1rem', borderRadius: '8px', maxWidth: '600px', width: '100%', textAlign: 'left', marginBottom: '2rem', overflowX: 'auto', fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {this.state.error?.toString()}
          </div>
          <button 
            className="btn btn-primary" 
            onClick={() => window.location.reload()}
            style={{ padding: '0.5rem 1.5rem' }}
          >
            Reload Application
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
