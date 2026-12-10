import './style.css';
import { Experience } from './experience/Experience.js';

const canvas = document.querySelector('#webgl-canvas');
const topHud = document.querySelector('#top-hud');
const balanceBar = document.querySelector('#balance-bar');
const balanceRed = document.querySelector('#balance-red');
const balanceDivider = document.querySelector('.balance-divider');
const introSelect = document.querySelector('#intro-select');
const pickAkaBtn = document.querySelector('#pick-aka');
const pickAoBtn = document.querySelector('#pick-ao');
const hajimeBanner = document.querySelector('#hajime-banner');
const victoryPill = document.querySelector('#victory-pill');
const victoryDot = document.querySelector('#victory-dot');
const bustedOverlay = document.querySelector('#busted-overlay');
const bustedTitle = document.querySelector('#busted-title');
const bustedRetry = document.querySelector('#busted-retry');
const victoryOverlay = document.querySelector('#victory-overlay');
const victoryBand = document.querySelector('#victory-band');
const victoryKicker = document.querySelector('#victory-kicker');
const victoryTitle = document.querySelector('#victory-title');
const victoryRetry = document.querySelector('#victory-retry');
const soundToggle = document.querySelector('#sound-toggle');

let hajimeTimeout = null;
let victoryBannerTimeout = null;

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
    bustedOverlay.hidden = true;
    victoryOverlay.hidden = true;
    topHud.classList.remove('is-hidden');
    playHajimeBanner(team);
  },
  onBalanceChange: ({ redRatio, winner }) => {
    const pct = Math.max(0, Math.min(100, redRatio * 100));
    balanceRed.style.width = `${pct.toFixed(1)}%`;
    if (balanceDivider) {
      balanceDivider.style.left = `${pct.toFixed(1)}%`;
    }
    balanceBar.classList.toggle('is-complete', pct <= 0.1 || pct >= 99.9);

    if (!winner) {
      victoryPill.hidden = true;
      victoryOverlay.hidden = true;
    }
  },
  onVictoryTada: (winner) => {
    const isBlue = winner === 'blue';
    victoryDot.classList.toggle('is-blue', isBlue);
    if (victoryBannerTimeout) clearTimeout(victoryBannerTimeout);
    victoryBannerTimeout = setTimeout(() => {
      victoryBand.classList.toggle('is-blue', isBlue);
      victoryTitle.classList.toggle('is-blue', isBlue);
      victoryKicker.textContent = isBlue ? 'AO NO KACHI!' : 'AKA NO KACHI!';
      victoryTitle.textContent = 'YOU WIN!';
      victoryOverlay.hidden = false;
    }, 950);
  },
  onGameOver: (scoringTeam) => {
    bustedTitle.classList.toggle('is-blue', scoringTeam === 'blue');
    bustedOverlay.hidden = false;
  },
});

const syncSoundToggle = () => {
  const muted = experience.isMuted();
  soundToggle.textContent = muted ? '🔇' : '🔊';
  soundToggle.classList.toggle('is-muted', muted);
  soundToggle.setAttribute('aria-pressed', String(muted));
};
syncSoundToggle();

soundToggle.addEventListener('click', () => {
  experience.toggleMute();
  syncSoundToggle();
});

pickAkaBtn.addEventListener('click', () => experience.selectIntroTeam('red'));
pickAoBtn.addEventListener('click', () => experience.selectIntroTeam('blue'));

const handleReset = () => {
  experience.sound.playButtonClick();
  if (hajimeTimeout) clearTimeout(hajimeTimeout);
  if (victoryBannerTimeout) clearTimeout(victoryBannerTimeout);
  hajimeBanner.hidden = true;
  hajimeBanner.classList.remove('is-playing');
  bustedOverlay.hidden = true;
  victoryOverlay.hidden = true;
  victoryPill.hidden = true;
  topHud.classList.add('is-hidden');
  introSelect.hidden = false;
  experience.resetMatch();
};

victoryPill.addEventListener('click', handleReset);
victoryRetry.addEventListener('click', handleReset);
bustedRetry.addEventListener('click', handleReset);
