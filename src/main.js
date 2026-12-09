import './style.css';
import { Experience } from './experience/Experience.js';

const canvas = document.querySelector('#webgl-canvas');
const balanceRed = document.querySelector('#balance-red');
const btnReset = document.querySelector('#btn-reset');
const victoryPill = document.querySelector('#victory-pill');
const victoryDot = document.querySelector('#victory-dot');

const experience = new Experience(canvas, {
  onBalanceChange: ({ redRatio, winner }) => {
    const pct = Math.max(0, Math.min(100, redRatio * 100));
    balanceRed.style.width = `${pct.toFixed(1)}%`;

    if (!winner) {
      victoryPill.hidden = true;
    }
  },
  onVictoryTada: (winner) => {
    victoryDot.classList.toggle('is-blue', winner === 'blue');
    victoryPill.hidden = false;
  },
});

const handleReset = () => {
  victoryPill.hidden = true;
  experience.resetMatch();
};

btnReset.addEventListener('click', handleReset);
victoryPill.addEventListener('click', handleReset);
