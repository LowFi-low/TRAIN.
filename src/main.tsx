import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { StoreProvider } from './state/store';
import { ConfirmProvider } from './ui/components';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode><StoreProvider><ConfirmProvider><App /></ConfirmProvider></StoreProvider></StrictMode>,
);
if (import.meta.env.PROD && !import.meta.env.VITE_SINGLE && 'serviceWorker' in navigator)
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
