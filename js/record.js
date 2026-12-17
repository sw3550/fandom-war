// Turns a finished (or unfinished) game into a Markdown review file.
// No DOM code here, so tools/record-sample.js can run it in Node.

import {
  CARDS, TIER_NAMES, AI_STYLES, CONFIG, DRAW_MODES,
} from './data.js';

// The name shown on screen and in the file. Change it here.
export const RECORD_NAME = '动态';
export const RULES_VERSION = 'v0.7';

// "路人粉 ×3、打榜" from a list of labels. Kept cards are marked.
function groupCards(items) {
  if (!items.length) return '无';
  const order = [];
  const counts = {};
  for (const it of items) {
    const key = typeof it === 'string' ? it : `${it.label}${it.kept ? '（留）' : ''}`;
    if (!(key in counts)) order.push(key);
    counts[key] = (counts[key] || 0) + 1;
  }
  return order.map((k) => (counts[k] > 1 ? `${k} ×${counts[k]}` : k)).join('、');
}

function marketLine(market) {
  return market.map(({ id, left }) => `${CARDS[id].zh}${CARDS[id].cost}钱·剩${left}`).join('　');
}

function playerTag(p) {
  return p.isAI ? `电脑，${AI_STYLES[p.style]}` : '你';
}

function pad(n) {
  return String(n).padStart(2, '0');
}

export function recordFileName(date = new Date()) {
  const d = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const t = `${pad(date.getHours())}${pad(date.getMinutes())}`;
  return `${RECORD_NAME}-${d}-${t}.md`;
}

export function recordMarkdown(game, date = new Date()) {
  const L = [];
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  L.push(`# ${RECORD_NAME} · 粉圈战争 ${day}`);
  L.push('');
  L.push(`- **规则版本** ${RULES_VERSION}`);
  L.push(`- **抽牌规则** ${DRAW_MODES[game.drawMode].zh}。${DRAW_MODES[game.drawMode].short}`);
  L.push(`- **存钱** 没花完的钱留到下回合，每回合扣 ${CONFIG.savingsFee} 块`);
  L.push(`- **玩家** ${game.players.map((p) => `${p.name}（${playerTag(p)}）`).join('，')}`);
  if (game.result) {
    const r = game.result;
    const names = r.winners.map((id) => game.players[id].name).join('、');
    const how = r.reason === 'top' ? '守住了顶流' : `${CONFIG.maxRounds} 轮打完时咖位最高`;
    L.push(`- **结果** ${names} 赢，${how}，打了 ${r.round} 轮`);
  } else {
    L.push(`- **结果** 还没打完，记录到第 ${game.round} 轮`);
  }
  L.push('');
  L.push('「（留）」是上回合留在手里的牌。');
  L.push('');

  for (const r of game.record.rounds) {
    L.push(`## 第 ${r.round} 轮`);
    L.push('');
    L.push(`- **公共事件** ${r.event.zh}。${r.event.text}`);
    const sched = r.schedules.some(Boolean)
      ? game.players.map((p, i) => {
        const s = r.schedules[i];
        return s ? `${p.name}「${s.zh}」${s.type}，要 ${s.need} 人，+${s.heat} 热度` : `${p.name} 无`;
      }).join('；')
      : '淡季，没有通告';
    L.push(`- **通告** ${sched}`);
    L.push('');

    for (const t of r.turns) {
      const p = game.players[t.pid];
      L.push(`### ${p.name}（${playerTag(p)}）`);
      L.push('');
      L.push(`- **开始时** ${TIER_NAMES[t.tier]}，热度 ${t.heat}，牌组 ${t.deckSize} 张，黑粉 ${t.antis}，存款 ${t.saved} 钱，底薪 ${t.basePay} 钱`);
      L.push(`- **手牌** ${groupCards(t.hand)}`);
      L.push(`- **市场** ${marketLine(t.market)}`);
      const acts = t.actions.filter((a) => !a.includes('没用完的') && !/存下 \d+ 钱$/.test(a));
      L.push('- **做了什么**');
      if (acts.length) for (const a of acts) L.push(`  - ${a}`);
      else L.push('  - 什么都没做');
      const ends = [];
      if (t.leftMoney) ends.push(`剩 ${t.leftMoney} 钱，扣 ${CONFIG.savingsFee} 块后存下 ${t.savedNext} 钱`);
      if (t.leftPeople) ends.push(`作废 ${t.leftPeople} 人`);
      ends.push(`留在手里 ${groupCards(t.kept)}`);
      if (t.discarded.length) ends.push(`超过上限弃掉 ${groupCards(t.discarded)}`);
      L.push(`- **结束时** ${ends.join('；')}`);
      L.push('');
    }

    if (r.settle.length) {
      L.push('### 结算');
      L.push('');
      for (const s of r.settle) L.push(`- ${s}`);
      L.push('');
    }
  }

  L.push('## 最后局面');
  L.push('');
  L.push('| 爱豆 | 谁 | 咖位 | 热度 | 牌组 | 黑粉 | 存款 |');
  L.push('|---|---|---|---|---|---|---|');
  const ranked = game.players.slice().sort((a, b) => game.score(b) - game.score(a));
  for (const p of ranked) {
    L.push(`| ${p.name} | ${playerTag(p)} | ${TIER_NAMES[p.tier]} | ${p.heat} | ${game.allCards(p).length} | ${game.antiCount(p)} | ${p.saved} |`);
  }
  L.push('');
  L.push('## 我的复盘');
  L.push('');
  L.push('（打完写几句，再贴进 docs/design-notes/playtest-log.md）');
  L.push('');
  return L.join('\n');
}
