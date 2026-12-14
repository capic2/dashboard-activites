import React from 'react';
import ReactDOM from 'react-dom/client';
import '@dashboard-activites/activity-ui/themes.css';
import '@dashboard-parapente/design-system/themes.css';
import App from './App';
import './style.css';

document.documentElement.dataset.activityTheme = 'karting';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
