// Play one AI-only game and print its review record, to check the format.
// Usage: node tools/record-sample.js [seed] [players]

import { Game } from '../js/engine.js';
import { aiTakeTurn } from '../js/ai.js';
import { recordMarkdown } from '../js/record.js';

const seed = Number(process.argv[2] || 1);
const n = Number(process.argv[3] || 4);
const drawMode = process.argv[4] || 'draw5';
const styles = ['climber', 'fighter', 'builder'];
const names = ['林屿', '沈星河', '江野', '顾言', '许念'];
const players = Array.from({ length: n }, (_, i) => ({
  name: names[i], isAI: true, style: styles[i % styles.length],
}));
const game = new Game({ players, seed, drawMode });
let guard = 0;
while (!game.over && guard++ < 500) aiTakeTurn(game, game.current);
console.log(recordMarkdown(game));
