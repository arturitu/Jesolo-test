import './style.css';
import { Experience } from './experience/Experience.js';

const canvas = document.querySelector('#webgl-canvas');
const topHud = document.querySelector('#top-hud');
const balanceRed = document.querySelector('#balance-red');
const btnReset = document.querySelector('#btn-reset');
const introSelect = document.querySelector('#intro-select');
const pickAkaBtn = document.querySelector('#pick-aka');
const pickAoBtn = document.querySelector('#pick-ao');
const hajimeBanner = document.querySelector('#hajime-banner');
const victoryPill = document.querySelector('#victory-pill');
const victoryDot = document.querySelector('#victory-dot');

let hajimeTimeout = null;

function playHajimeBanner(team) {
  if (hajimeTimeout) clearTimeout(hajimeTimeout);
  hajimeBanner.classList.toggle('is-blue', team === 'blue');
  hajimeBanner.classList.remove('is-playing');
  hajimeBanner.hidden = false;
  // Force reflow so re-triggering after reset always plays the pop animation cleanly
  void hajimeBanner.offsetWidth;
  hajimeBanner.classList.add('is-playing');
  hajimeTimeout = setTimeout(() => {
    hajimeBanner.hidden = true;
    hajimeBanner.classList.remove('is-playing');
  }, 1180);
}

const experience = new Experience(canvas, {
  onIntroHajime: (team) => {
    introSelect.hidden = true;
    topHud.classList.remove('is-hidden');
    playHajimeBanner(team);
  },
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

pickAkaBtn.addEventListener('click', () => experience.selectIntroTeam('red'));
pickAoBtn.addEventListener('click', () => experience.selectIntroTeam('blue'));

const handleReset = () => {
  if (hajimeTimeout) clearTimeout(hajimeTimeout);
  hajimeBanner.hidden = true;
  hajimeBanner.classList.remove('is-playing');
  victoryPill.hidden = true;
  topHud.classList.add('is-hidden');
  introSelect.hidden = false;
  experience.resetMatch();
};

btnReset.addEventListener('click', handleReset);
victoryPill.addEventListener('click', handleReset);
