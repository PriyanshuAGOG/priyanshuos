import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import '@fontsource/sacramento/400.css';
import './styles/base.css';
import './styles/screens.css';
import './styles/work.css';
import './styles/takes.css';
import './styles/victus.css';
import './styles/winos.css';
import './styles/phone.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
