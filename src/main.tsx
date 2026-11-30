import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import Scoreboard from './Scoreboard.tsx';
import './index.css';

// Check if this is the scoreboard window
const urlParams = new URLSearchParams(window.location.search);
const isScoreboard = urlParams.get('type') === 'scoreboard';

// Get scores from URL parameters if this is the scoreboard
const blueScore = parseInt(urlParams.get('blue') || '0', 10);
const redScore = parseInt(urlParams.get('red') || '0', 10);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {isScoreboard ? (
      <Scoreboard blueScore={blueScore} redScore={redScore} />
    ) : (
      <App />
    )}
  </StrictMode>
);