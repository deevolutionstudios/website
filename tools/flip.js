// Project Flip: the studio's secret game page (/flip/). Richard, Nov 23, 2026: hide the game's name, show no screens,
// a roster of Season 1 fighters in silhouette, one revealed every Monday, and an alpha tester sign-up.
// THIS REPO IS PUBLIC: only fighters already revealed may be listed here, and only their art may be in assets/img/flip.
// The full plan (who comes out when) lives in the game's own private repo (docs/project-flip-reveals.md); the
// weekly reveal adds the next fighter here, copies its art in as f-<random>.webp, rebuilds and pushes.
// shadow-N.webp are the silhouettes, in reveal order; `n` is the fighter's place in that order.
module.exports = {
  total: 8,
  start: '2026-11-23', // the first Monday; fighter n is revealed on start + 7 * (n - 1) days, 09:00 Berlin
  revealed: [
    { n: 1, name: 'Fritz', file: 'f-934f536b83', faction: 'Blowhard',
      line: 'A marten who chews through cables for fun. Sparks follow him everywhere, and so does trouble.' },
    { n: 2, name: 'Lullabone', file: 'f-541a7f7752', faction: 'Deadbeat',
      line: 'A sweet skeleton granny with a music box. One little tune, and you\'re fast asleep.' },
    { n: 3, name: 'Quillbert', file: 'f-6b4cfb95cd', faction: 'Lightweight',
      line: 'A golden porcupine bouncer in a tuxedo two sizes too small. Hit him, and you\'ll feel it.' },
    { n: 4, name: 'Strikebone', file: 'f-5d576716a9', faction: 'Deadbeat',
      line: 'A punk skeleton bowler. One ball, as many pins as he can knock down.' },
    { n: 5, name: 'Noshferatu', file: 'f-52994f04f0', faction: 'Deadbeat',
      line: 'A vampire gourmand with a bib, a fork and a very big appetite.' },
    { n: 6, name: 'Brawlinda', file: 'f-eb7d69736a', faction: 'Knucklehead',
      line: 'Red mohawk, steel gloves, and already looking for the next one.' },
  ],
};
