import './style.css';
import { Experience } from './experience/Experience.js';

const viewport = document.querySelector('.viewport');
const canvas = document.querySelector('#webgl-canvas');
const fpsCounter = document.querySelector('#fps-counter');
const gestureHint = document.querySelector('#gesture-hint');
const btnClean = document.querySelector('#btn-clean');
const btnLight = document.querySelector('#btn-light');
const lightNameEl = document.querySelector('#light-name');
const btnMagnet = document.querySelector('#btn-magnet');
const magnetNameEl = document.querySelector('#magnet-name');
const btnHajime = document.querySelector('#btn-hajime');
const btnView = document.querySelector('#btn-view');
const viewNameEl = document.querySelector('#view-name');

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
  onFirstInteraction: dismissHint,
});

lightNameEl.textContent = experience.currentLightLabel;
viewNameEl.textContent = experience.currentViewLabel;

btnLight.addEventListener('click', () => {
  dismissHint();
  lightNameEl.textContent = experience.cycleAtmosphere();
});

btnMagnet.addEventListener('click', () => {
  dismissHint();
  const isMagnet = experience.toggleMagnetMode();
  viewport.classList.toggle('is-magnet', isMagnet);
  btnMagnet.classList.toggle('is-active', isMagnet);
  btnMagnet.setAttribute('aria-pressed', String(isMagnet));
  magnetNameEl.textContent = isMagnet ? 'Imán' : 'Agarrar';
});

btnHajime.addEventListener('click', () => {
  dismissHint();
  experience.triggerHajime();
});

btnView.addEventListener('click', () => {
  dismissHint();
  viewNameEl.textContent = experience.cycleCameraView();
});

btnClean.addEventListener('click', () => {
  dismissHint();
  const isClean = viewport.classList.toggle('is-clean');
  btnClean.classList.toggle('is-active', isClean);
  btnClean.setAttribute('aria-pressed', String(isClean));
  btnClean.textContent = isClean ? 'UI' : 'Rec';
});
