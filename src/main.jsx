import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import './index.css';
import { Analytics } from '@vercel/analytics/react';

const IS_OFFLINE = (import.meta.env.VITE_HUB_MODE || 'web').startsWith('offline');

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    {!IS_OFFLINE && <Analytics />}
  </React.StrictMode>,
);
