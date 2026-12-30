// Après la compilation web : ajoute ce qu'il faut pour « Ajouter à l'écran d'accueil ».
const fs = require('fs');
const file = 'dist/index.html';
const tags = [
  '<link rel="manifest" href="/manifest.json"/>',
  '<link rel="apple-touch-icon" href="/apple-touch-icon.png"/>',
  '<meta name="apple-mobile-web-app-capable" content="yes"/>',
  '<meta name="mobile-web-app-capable" content="yes"/>',
  '<meta name="apple-mobile-web-app-title" content="Dalon"/>',
  '<meta name="apple-mobile-web-app-status-bar-style" content="default"/>',
  '<meta name="theme-color" content="#FFFFFF"/>',
  '<meta name="description" content="Dalon, le dressing de l\'île : achète et vends tes sapes, baskets et bijoux à La Réunion."/>',
].join('');
let html = fs.readFileSync(file, 'utf8');
html = html.replace('<html lang="en">', '<html lang="fr">').replace('</head>', `${tags}</head>`);
fs.writeFileSync(file, html);
