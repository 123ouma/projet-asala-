import { StrictMode, Component, type ReactNode, type ErrorInfo } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles/index.css';
class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* Sensitive data must never be logged. */
  }
  render() {
    return this.state.failed ? (
      <div className="route-error">
        <h1>Un instant, s’il vous plaît.</h1>
        <p>L’affichage a rencontré un problème. Rechargez votre espace.</p>
        <button className="button button-primary" onClick={() => location.reload()}>
          Recharger l’application
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
