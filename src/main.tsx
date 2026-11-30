import './lib/storage-migration';
import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '@/app/App';
import { initTheme } from '@/store/theme';
import './index.css';
import './styles/light-theme.css';

initTheme();

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
