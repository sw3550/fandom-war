// Run many games between AI players and print summary numbers.
// Usage: node tools/simulate.js [games] [players]

import { Game } from '../js/engine.js';
import { aiTakeTurn } from '../js/ai.js';
import { TIER_NAMES } from '../js/data.js';

const games = Number(process.argv[2] || 500);
const n = Number(process.argv[3] || 4);
const drawMode = process.argv[4] || 'draw5';
const styles = ['climber', 'fighter', 'builder'];

const stats = {
  rounds: [], top: 0, limit: 0, shared: 0,
  styleWins: {}, styleGames: {}, seatWins: Array(n).fill(0),
  finalTiers: [0, 0, 0, 0], antis: [], attacks: [], errors: 0,
};

for (let g = 0; g < games; g++) {
  const players = Array.from({ length: n }, (_, i) => ({
    name: `AI${i}`, isAI: true, style: styles[(g + i) % styles.length],
  }));
  let game;
  try {
    game = new Game({ players, seed: 1000 + g, drawMode });
    let guard = 0;
    while (!game.over && guard++ < 500) aiTakeTurn(game, game.current);
    if (!game.over) throw new Error('game did not end');
  } catch (e) {
    stats.errors += 1;
    if (stats.errors < 3) console.error(e);
    continue;
  }
  const r = game.result;
  stats.attacks.push(game.log.filter((e) => e.kind === 'attack' && e.text.includes('针对') || e.text.includes('拉踩：')).length);
  stats.rounds.push(r.round);
  stats.handled = (stats.handled || 0) + game.log.filter((e) => e.text.includes('处理掉手里')).length;
  if (r.reason === 'top') stats.top += 1; else stats.limit += 1;
  if (r.winners.length > 1) stats.shared += 1;
  for (const p of game.players) {
    stats.styleGames[p.style] = (stats.styleGames[p.style] || 0) + 1;
    stats.finalTiers[p.tier] += 1;
    stats.antis.push(game.antiCount(p));
  }
  for (const id of r.winners) {
    const p = game.players[id];
    stats.styleWins[p.style] = (stats.styleWins[p.style] || 0) + 1 / r.winners.length;
    stats.seatWins[id] += 1 / r.winners.length;
  }
}

const avg = (a) => (a.reduce((s, x) => s + x, 0) / a.length).toFixed(2);
const played = stats.rounds.length;
console.log(`games ${played} (errors ${stats.errors}), players ${n}, draw mode ${drawMode}`);
console.log(`avg rounds ${avg(stats.rounds)}`);
console.log(`ended by 顶流 ${stats.top}, by round limit ${stats.limit}, shared wins ${stats.shared}`);
console.log('win rate by style', Object.fromEntries(Object.entries(stats.styleWins)
  .map(([s, w]) => [s, (w / (stats.styleGames[s] / n)).toFixed(2)])));
console.log('win share by seat', stats.seatWins.map((w) => (w / played).toFixed(2)).join(' '));
console.log('final tiers', stats.finalTiers.map((k, i) => `${TIER_NAMES[i]} ${k}`).join(', '));
console.log(`avg attacks per game ${avg(stats.attacks)}`);
console.log(`avg anti-fans per player at end ${avg(stats.antis)}`);
console.log(`anti-fans handled with 1 person, per game ${((stats.handled || 0) / played).toFixed(2)}`);
