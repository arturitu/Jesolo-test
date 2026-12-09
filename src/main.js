import './style.css';
import { Experience } from './experience/Experience.js';

const viewport = document.querySelector('.viewport');
const canvas = document.querySelector('#webgl-canvas');
const balanceRed = document.querySelector('#balance-red');
const fpsCounter = document.querySelector('#fps-counter');
const gestureHint = document.querySelector('#gesture-hint');
const btnReset = document.querySelector('#btn-reset');
const btnClean = document.querySelector('#btn-clean');
const victoryPill = document.querySelector('#victory-pill');
const victoryDot = document.querySelector('#victory-dot');

let hintDismissed = false;
const dismissHint = () => {
  if (hintDismissed) return;
  hintDismissed = true;
  gestureHint.classList.add('is-hidden');
};

const experience = new Experience(canvas, {
  onFpsUpdate: (fps) => {
    fpsCounter.textContent = `${fps} FPS`;
  },
  onBalanceChange: ({ redRatio, winner }) => {
    const pct = Math.max(0, Math.min(100, redRatio * 100));
    balanceRed.style.width = `${pct.toFixed(1)}%`;

    if (winner) {
      victoryDot.classList.toggle('is-blue', winner === 'blue');
      victoryPill.hidden = false;
    } else {
      victoryPill.hidden = true;
    }
  },
  onFirstInteraction: dismissHint,
});

const handleReset = () => {
  dismissHint();
  victoryPill.hidden = true;
  experience.resetMatch();
};

btnReset.addEventListener('click', handleReset);
victoryPill.addEventListener('click', handleReset);

btnClean.addEventListener('click', () => {
  dismissHint();
  const isClean = viewport.classList.toggle('is-clean');
  btnClean.classList.toggle('is-active', isClean);
  btnClean.setAttribute('aria-pressed', String(isClean));
  btnClean.textContent = isClean ? 'UI' : 'Rec';
});
