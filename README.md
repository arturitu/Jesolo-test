# Jesolo 3D — Vanilla Three.js + Vite Starter

Plantilla base para proyectos web 3D interactivos con **Vanilla Three.js** y **Vite**, pensada para iterar y probar directamente en móvil (táctil, DPR controlado, HUD adaptado a safe-area) y desplegar automáticamente en **GitHub Pages**.

## Demo en GitHub Pages

Una vez activado GitHub Pages en el repositorio, la build se publica automáticamente en:

- `https://arturitu.github.io/Jesolo-test/`

## Estructura del proyecto

```text
├── .github/workflows/deploy.yml   # Build + deploy automático a GitHub Pages
├── public/favicon.svg             # Favicon
├── src/
│   ├── experience/
│   │   ├── Experience.js          # Renderer, cámara, luces, OrbitControls, raycasting y loop
│   │   └── Sculpture.js           # Geometría principal, presets de material PBR e impulso táctil
│   ├── main.js                    # Punto de entrada y conexión con el HUD
│   └── style.css                  # Estilos fullscreen + HUD móvil
├── index.html
└── vite.config.js
```

## Scripts

```bash
npm install
npm run dev      # Servidor de desarrollo local
npm run build    # Build de producción en ./dist
npm run preview  # Previsualización de la build
```
