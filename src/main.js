import './style.css';
import { Experience } from './experience/Experience.js';

const canvas = document.querySelector('#webgl-canvas');
const fpsCounter = document.querySelector('#fps-counter');
const gestureHint = document.querySelector('#gesture-hint');
const btnMaterial = document.querySelector('#btn-material');
const materialNameEl = document.querySelector('#material-name');
const btnRotate = document.querySelector('#btn-rotate');
const btnWireframe = document.querySelector('#btn-wireframe');
const btnReset = document.querySelector('#btn-reset');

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
  onMaterialChange: (name) => {
    materialNameEl.textContent = name;
  },
  onFirstInteraction: dismissHint,
});

btnMaterial.addEventListener('click', () => {
  dismissHint();
  const nextName = experience.cycleMaterial();
  materialNameEl.textContent = nextName;
});

btnRotate.addEventListener('click', () => {
  dismissHint();
  const active = experience.toggleAutoRotate();
  btnRotate.classList.toggle('is-active', active);
  btnRotate.setAttribute('aria-pressed', String(active));
});

btnWireframe.addEventListener('click', () => {
  dismissHint();
  const active = experience.toggleWireframe();
  btnWireframe.classList.toggle('is-active', active);
  btnWireframe.setAttribute('aria-pressed', String(active));
});

btnReset.addEventListener('click', () => {
  dismissHint();
  experience.resetCamera();
});
