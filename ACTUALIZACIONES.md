# Cómo actualizar sin romper la otra parte

## Solo panel administrativo
`src/components/`: `Panel.jsx`, `PlanEditor.jsx`, `AdminStats.jsx`, `panel.css`
`src/utils/plans.js` · `server/gyms.js` · `server/stats.js`

## Solo app del socio
`src/components/Dashboard.jsx` (Inicio del socio; **no** es el panel admin), el resto de `src/components/`,
`src/index.css` y los demás archivos de `src/utils/` y `src/data/` que no están abajo.

## Compartidos (probar las dos partes si cambian)
`src/App.jsx`, `server/index.js`, `src/utils/api.js`, `src/utils/auth.js`, `src/utils/helpers.js`,
`src/utils/privacy.js`, `src/components/PrivacyNotice.jsx`, `src/data/seed.js`, `package.json`

## Antes de cada actualización
`git add -A && git commit -m "antes de actualizar"`
Para deshacer un archivo: `git checkout -- ruta/del/archivo`
