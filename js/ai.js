// Simple rule-based opponents. They play a whole turn by calling the same
// engine methods a human uses, so they cannot break the rules.
//
// Styles
//   climber  冲榜型  spends money on chart voting and red materials
//   fighter  搞事型  buys and plays black materials and lift-and-trash
//   builder  囤卡型  buys strong fans early, pushes heat later

import { CARDS, CONFIG } from './data.js';

const has = (p, id) => p.hand.some((c) => c.id === id);
const firstOf = (p, id) => p.hand.find((c) => c.id === id);
const countIn = (cards, id) => cards.filter((c) => c.id === id).length;

// The rival most worth attacking. Anyone in 顶流 comes first.
function pickTarget(game, p) {
  const rivals = game.rivals(p.id);
  const top = rivals.find((q) => q.tier === 3);
  if (top) return top;
  const sorted = rivals.slice().sort((a, b) => game.score(b) - game.score(a));
  // Fighters sometimes go after the second-best to stir things up.
  if (p.style === 'fighter' && sorted.length > 1 && game.rng() < 0.25) return sorted[1];
  return sorted[0];
}

function someoneOnTop(game, p) {
  return game.rivals(p.id).some((q) => q.tier === 3);
}

function wantsToChart(game, p) {
  if (someoneOnTop(game, p)) return false;
  if (p.style === 'climber') return true;
  if (p.heat >= 6) return true;
  if (game.round >= 7) return true;
  if (p.style === 'builder') return game.round >= 5;
  return p.money < 4;
}

// The AI's buy wishes in order. With anyCost, cost is ignored (stock still counts).
function chooseBuy(game, p, anyCost = false) {
  const m = anyCost ? Infinity : p.money;
  const all = game.allCards(p);
  const rnd = game.rng();
  const can = (id) => game.marketCount(id) > 0 && CARDS[id].cost <= m;
  const target = pickTarget(game, p);
  const late = game.round >= 8;
  const antis = countIn(all, 'fan_anti');

  const wish = [];
  const gap = game.score(target) - game.score(p);
  if (someoneOnTop(game, p)) wish.push('mat_black_l', 'mat_black_m', 'mat_black_s');
  // Everyone gangs up on a runaway leader.
  if (target.tier >= 2 || gap >= 6) wish.push(m >= 5 ? 'mat_black_m' : 'mat_black_s');
  if (target.tier >= 2 && p.style !== 'builder') wish.push('mat_black_l');
  if (p.tier >= 1 && (p.style !== 'fighter' || late)) wish.push('mat_red_l');
  if (antis >= 3 && countIn(all, 'act_charity') === 0) wish.push('act_charity');

  if (p.style === 'climber') {
    wish.push(late ? 'mat_red_m' : 'fan_bigfan', 'mat_red_m', 'fan_fansite', 'fan_data', 'mat_red_s', 'act_chart');
  } else if (p.style === 'fighter') {
    wish.push('mat_black_m', 'act_lift', rnd < 0.5 ? 'fan_spender' : 'fan_bigfan', 'fan_squad', 'mat_black_s', 'fan_sasaeng', 'act_chart');
  } else {
    if (!late) wish.push('fan_spender', 'fan_bigfan', 'fan_fansite', 'fan_data', 'fan_squad');
    wish.push('mat_red_m', 'act_lift', 'mat_red_s', 'act_chart');
  }
  if (countIn(all, 'fan_squad') === 0 && game.round >= 3) wish.push('fan_squad');
  wish.push('act_chart', 'mat_red_s');
  return wish.find(can) || null;
}

// How much an AI wants to keep a card when it must discard. Higher is kept.
const KEEP_VALUE = {
  fan_anti: 0, fan_passerby: 1, act_chart: 2, fan_sasaeng: 3, act_charity: 3,
  mat_red_s: 4, mat_black_s: 4, fan_squad: 5, fan_data: 5, fan_fansite: 5, act_lift: 5,
  fan_spender: 6, fan_bigfan: 6, mat_red_m: 7, mat_black_m: 7, mat_red_l: 9, mat_black_l: 9,
};

export function aiDiscard(game, pid) {
  const p = game.players[pid];
  if (p.mustDiscard <= 0) return;
  const antis = game.antiCount(p);
  const value = (c) => (c.id === 'act_charity' && antis >= 2 ? 5 : KEEP_VALUE[c.id] ?? 3);
  const out = p.hand.slice().sort((a, b) => value(a) - value(b)).slice(0, p.mustDiscard);
  game.discardExcess(pid, out.map((c) => c.uid));
}

export function aiTakeTurn(game, pid) {
  const p = game.players[pid];
  if (game.over || game.current !== pid) return;
  const play = (card, opts) => game.playCard(pid, card.uid, opts);

  // 1. Draw more cards first.
  while (has(p, 'fan_bigfan')) play(firstOf(p, 'fan_bigfan'));

  // 2. Fan cards that are always good to play.
  for (const id of ['fan_spender', 'fan_data', 'fan_fansite', 'fan_squad']) {
    while (has(p, id)) play(firstOf(p, id));
  }
  while (has(p, 'fan_sasaeng')) {
    const take = (p.style === 'fighter' || someoneOnTop(game, p)) ? 'mat_black_s' : 'mat_red_s';
    play(firstOf(p, 'fan_sasaeng'), { take });
  }

  // 3. Split passerby fans between money and people.
  const lifts = game.eventIs('clean') ? 0 : p.hand.filter((c) => c.id === 'act_lift').length;
  let need = lifts;
  if (game.drawMode === 'refill') need += p.hand.filter((c) => c.id === 'fan_anti').length;
  if (p.schedule) need += p.schedule.need + (game.rng() < 0.5 ? 1 : 0);
  while (has(p, 'fan_passerby')) {
    play(firstOf(p, 'fan_passerby'), { resource: p.people < need ? 'people' : 'money' });
  }

  // 4. Follow the schedule if possible, keeping people for lift-and-trash
  //    and, in refill mode, for anti-fans stuck in hand.
  const stuck = game.drawMode === 'refill' ? p.hand.filter((c) => c.id === 'fan_anti').length : 0;
  if (p.schedule) {
    const spare = p.people - lifts - stuck;
    if (spare >= p.schedule.need) game.commitPeople(pid, spare);
    else if (p.people >= p.schedule.need) game.commitPeople(pid, p.schedule.need);
  }

  // 4b. Refill mode. Spend spare people to get anti-fans out of the hand.
  if (game.drawMode === 'refill') {
    while (has(p, 'fan_anti') && p.people > lifts) play(firstOf(p, 'fan_anti'));
  }

  // 5. Materials.
  for (const id of ['mat_red_l', 'mat_red_m', 'mat_red_s']) {
    while (has(p, id)) play(firstOf(p, id));
  }
  for (const id of ['mat_black_l', 'mat_black_m', 'mat_black_s']) {
    while (has(p, id)) play(firstOf(p, id), { target: pickTarget(game, p).id });
  }

  // 6. Lift-and-trash.
  while (has(p, 'act_lift') && p.people >= 1 && !game.eventIs('clean')) {
    const t = pickTarget(game, p);
    play(firstOf(p, 'act_lift'), { trash: t.id, lift: pid });
  }

  // 7. Clean up anti-fans.
  if (game.eventIs('festival')) game.festival(pid);
  const antis = p.hand.filter((c) => c.id === 'fan_anti').length + p.discard.filter((c) => c.id === 'fan_anti').length;
  while (has(p, 'act_charity') && p.money >= 2 && antis >= 1) {
    play(firstOf(p, 'act_charity'));
    break;
  }

  // 8. Chart voting or save money for buying.
  if (wantsToChart(game, p)) {
    while (has(p, 'act_chart') && p.money >= 1) {
      const keep = (p.style === 'builder' && game.round < 7) ? 2 : 0;
      const amount = Math.min(3, Math.max(1, p.money - keep));
      play(firstOf(p, 'act_chart'), { amount });
    }
  }

  // 9. Save up instead, if the card it wants most costs 5 or more and it can
  //    afford it next turn after the savings fee.
  const top = chooseBuy(game, p, true);
  let saving = false;
  if (top) {
    const cost = CARDS[top].cost;
    const afterFee = p.money - CONFIG.savingsFee;
    saving = cost >= 5 && cost > p.money && p.money >= 3 && cost - afterFee <= 4;
  }

  // 10. Buy.
  for (let guard = 0; !saving && guard < 6 && p.money >= 2; guard++) {
    const id = chooseBuy(game, p);
    if (!id) break;
    game.buy(pid, id);
  }

  const res = game.endTurn(pid);
  if (res.mustDiscard) aiDiscard(game, pid);
}
