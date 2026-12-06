import React from 'react';

export default class ErrorBoundary extends React.Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="restore-session">
        <h1>Could not open this page</h1>
        <p role="alert">Reload the app to continue.</p>
        <button type="button" className="button" onClick={() => window.location.reload()}>Reload app</button>
      </main>
    );
  }
}
