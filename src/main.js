import './style.css';
import { Experience } from './experience/Experience.js';

const viewport = document.querySelector('.viewport');
const canvas = document.querySelector('#webgl-canvas');
const fpsCounter = document.querySelector('#fps-counter');
const gestureHint = document.querySelector('#gesture-hint');
const btnClean = document.querySelector('#btn-clean');

let hintDismissed = false;
const dismissHint = () => {
  if (hintDismissed) return;
  hintDismissed = true;
  gestureHint.classList.add('is-hidden');
};

new Experience(canvas, {
  onFpsUpdate: (fps) => {
    fpsCounter.textContent = `${fps} FPS`;
  },
  onFirstInteraction: dismissHint,
});

btnClean.addEventListener('click', () => {
  dismissHint();
  const isClean = viewport.classList.toggle('is-clean');
  btnClean.classList.toggle('is-active', isClean);
  btnClean.setAttribute('aria-pressed', String(isClean));
  btnClean.textContent = isClean ? 'UI' : 'Rec';
});
