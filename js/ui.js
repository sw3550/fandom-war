// Browser interface. Draws the whole screen from the game state after every action.

import { Game } from './engine.js';
import { aiTakeTurn } from './ai.js';
import { GUIDE } from './guide.js';
import {
  recordMarkdown, recordFileName, RECORD_NAME, RULES_VERSION,
} from './record.js';
import {
  CARDS, MARKET_ORDER, TIER_NAMES, CONFIG, AI_STYLES, DRAW_MODES, ACTIONS,
} from './data.js';

const app = document.getElementById('app');
const toastEl = document.getElementById('toast');
const RULES_URL = 'https://github.com/sw3550/fandom-war/tree/main/docs/rules';
const AI_NAMES = ['林屿', '沈星河', '江野', '顾言'];
const SPEEDS = { 快: 300, 中: 900, 慢: 1600 };

let game = null;
const ME = 0;
let modal = null; // { title, options: [{label, sub, value}], onPick }
let speed = '中';
let aiTimer = null;
let setup = { name: '我家爱豆', ais: 3, drawMode: 'draw5' };
let showRules = false;
let hideOver = false;
let guidePage = null; // index into GUIDE while the guide is open
let showRecord = false;
let discardSel = new Set();

const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]));

function toast(msg) {
  toastEl.textContent = msg;
  toastEl.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => { toastEl.hidden = true; }, 2200);
}

// ---------- setup ----------

function renderSetup() {
  app.innerHTML = `
  <div class="setup">
    <h1>粉圈战争 <small>${RULES_VERSION} 试玩</small></h1>
    <p>你是一家粉丝的粉头。招人、打榜、放料、拉踩，把自家爱豆推上顶流。</p>
    <button class="guide-btn" data-act="guide">第一次玩？先看怎么玩</button>
    <label>你家爱豆的名字
      <input id="idol-name" maxlength="8" value="${esc(setup.name)}">
    </label>
    <div class="row">电脑对手
      ${[2, 3, 4].map((k) => `<button class="pill ${setup.ais === k ? 'on' : ''}" data-act="ais" data-n="${k}">${k} 家</button>`).join('')}
    </div>
    <div class="modes">抽牌规则 <small class="muted">两种都在试，挑一种玩</small>
      ${Object.entries(DRAW_MODES).map(([id, m]) => `<button class="mode ${setup.drawMode === id ? 'on' : ''}" data-act="mode" data-mode="${id}"><b>${m.zh}</b><small>${m.short}</small></button>`).join('')}
    </div>
    <button class="big" data-act="start">开始</button>
    <p class="hint">规则全文在 <a href="${RULES_URL}" target="_blank" rel="noopener">GitHub 的 docs 文件夹</a>。游戏里点右上角“规则”可以看速查。打完一局可以下载「${RECORD_NAME}」，记下每家每一轮的手牌和选择，拿来复盘。</p>
  </div>
  ${guidePage !== null ? guideHTML() : ''}`;
}

function guideHTML() {
  const g = GUIDE[guidePage];
  const last = guidePage === GUIDE.length - 1;
  return `<div class="overlay"><div class="dialog guide">
    <div class="muted small">怎么玩 · ${guidePage + 1}/${GUIDE.length}</div>
    <h3>${g.title}</h3>
    ${g.html(game ? game.drawMode : setup.drawMode)}
    <div class="guide-nav">
      <button data-act="guide-prev" ${guidePage === 0 ? 'disabled' : ''}>上一页</button>
      <span class="dots">${GUIDE.map((_, i) => `<i class="${i === guidePage ? 'on' : ''}"></i>`).join('')}</span>
      ${last ? '<button data-act="guide-close" class="primary">看完了</button>' : '<button data-act="guide-next" class="primary">下一页</button>'}
    </div>
    ${last ? '' : '<button class="link" data-act="guide-close">先不看了</button>'}
  </div></div>`;
}

function startGame() {
  const input = document.getElementById('idol-name');
  setup.name = (input && input.value.trim()) || '我家爱豆';
  const styles = Object.keys(AI_STYLES);
  const names = AI_NAMES.slice(0, setup.ais);
  const players = [{ name: setup.name, isAI: false }];
  const offset = Math.floor(Math.random() * styles.length);
  names.forEach((name, i) => {
    players.push({ name, isAI: true, style: styles[(i + offset) % styles.length] });
  });
  game = new Game({ players, seed: Date.now(), drawMode: setup.drawMode });
  modal = null;
  hideOver = false;
  showRecord = false;
  discardSel = new Set();
  render();
  runAI();
}

// ---------- AI turns ----------

function runAI() {
  clearTimeout(aiTimer);
  if (!game || game.over) { render(); return; }
  if (game.cur.isAI) {
    aiTimer = setTimeout(function tick() {
      // Wait while a dialog is open, so it doesn't jump around.
      if (showRecord || showRules || guidePage !== null) {
        aiTimer = setTimeout(tick, 400);
        return;
      }
      aiTakeTurn(game, game.current);
      render();
      runAI();
    }, SPEEDS[speed]);
  }
  render();
}

// ---------- drawing ----------

function render() {
  if (!game) { renderSetup(); return; }
  const me = game.players[ME];
  const myTurn = !game.over && game.current === ME;
  app.innerHTML = `
  <header class="top">
    <div><b>粉圈战争</b> · 第 ${game.round}/${CONFIG.maxRounds} 轮 <span class="tag">${DRAW_MODES[game.drawMode].zh}</span></div>
    <div class="top-btns">
      <select data-act="speed" aria-label="电脑速度">${Object.keys(SPEEDS).map((s) => `<option ${s === speed ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <button data-act="rules">规则</button>
      <button data-act="record">${RECORD_NAME}</button>
      <button data-act="restart">重开</button>
    </div>
  </header>
  <div class="layout">
    <div class="col">
      ${eventHTML()}
      ${boardHTML()}
      ${idolsHTML()}
      ${logHTML()}
    </div>
    <div class="col">
      ${meHTML(me, myTurn)}
      ${marketHTML(me, myTurn)}
    </div>
  </div>
  ${game.over && !hideOver ? overHTML() : ''}
  ${modal ? modalHTML() : ''}
  ${showRules ? rulesHTML() : ''}
  ${showRecord ? recordHTML() : ''}
  ${guidePage !== null ? guideHTML() : ''}`;
}

function recordHTML() {
  const text = recordMarkdown(game);
  return `<div class="overlay"><div class="dialog record">
    <h3>${RECORD_NAME}</h3>
    <p class="muted small">这一局每家每一轮的手牌、钱和人、市场，以及做了什么。下载下来是 .md 文件，可以直接贴进 playtest-log。${game.over ? '' : '这局还没打完，现在下载的是到目前为止的记录。'}</p>
    <div class="btns">
      <button class="primary" data-act="record-download">下载 .md</button>
      <button data-act="record-copy">复制全文</button>
      <button data-act="record-close">关闭</button>
    </div>
    <pre class="record-text">${esc(text)}</pre>
  </div></div>`;
}

function downloadRecord() {
  const blob = new Blob([recordMarkdown(game)], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = recordFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function copyRecord() {
  try {
    await navigator.clipboard.writeText(recordMarkdown(game));
    toast('复制好了');
  } catch (e) {
    toast('复制不了，请用下载');
  }
}

function eventHTML() {
  const e = game.event;
  return `<section class="panel event"><span class="tag">公共事件</span> <b>${e.zh}</b> ${e.text}</section>`;
}

function heatBar(p) {
  const pct = Math.max(0, Math.min(100, (p.heat / CONFIG.heatToPromote) * 100));
  return `<span class="heat"><span style="width:${pct}%"></span></span><span class="heat-n">${p.heat}</span>`;
}

function boardHTML() {
  const rows = [3, 2, 1, 0].map((t) => {
    const cap = game.caps[t];
    const here = game.players.filter((p) => p.tier === t);
    const capText = cap === Infinity ? '' : `<small>${here.length}/${cap}</small>`;
    const chips = here.map((p) => `
      <span class="chip ${p.id === ME ? 'me' : ''} ${p.id === game.current && !game.over ? 'now' : ''}">
        ${p.id === game.current && !game.over ? '▶ ' : ''}${esc(p.name)} ${heatBar(p)}
        ${p.waitingSince !== null ? '<em>等位</em>' : ''}
      </span>`).join('');
    return `<div class="tier t${t}"><div class="tier-name">${TIER_NAMES[t]} ${capText}</div><div class="tier-chips">${chips || '<span class="empty">—</span>'}</div></div>`;
  }).join('');
  return `<section class="panel board"><h3>咖位</h3>${rows}<p class="hint">热度到 ${CONFIG.heatToPromote} 升一级，掉到 0 以下降一级。冲上顶流后，等其他每家都行动过一次，到你自己回合开始时还在顶流就赢。</p></section>`;
}

function scheduleText(p) {
  const s = p.schedule;
  if (!s) return '<span class="muted">本轮无通告</span>';
  const ok = game.followed(p);
  return `「${s.zh}」${s.type}·要 ${s.need} 人·+${s.heat}热度 <span class="${ok ? 'ok' : 'muted'}">已派 ${p.committed}${ok ? ' ✓' : ''}</span>`;
}

function idolsHTML() {
  const rows = game.players.map((p) => `
    <div class="idol ${p.id === ME ? 'me' : ''}">
      <div><b>${esc(p.name)}</b> ${p.isAI ? `<span class="tag">${AI_STYLES[p.style]}</span>` : '<span class="tag you">你</span>'}
        <span class="muted">${TIER_NAMES[p.tier]} · 热度 ${p.heat}</span></div>
      <div class="sched">${scheduleText(p)}</div>
      <div class="muted small">牌组共 ${game.allCards(p).length} 张 · 黑粉 ${game.antiCount(p)} · 手牌 ${p.hand.length}${p.saved ? ` · 存款 ${p.saved} 钱` : ''}</div>
    </div>`).join('');
  return `<section class="panel idols"><h3>各家情况</h3>${rows}</section>`;
}

function logHTML() {
  const items = game.log.slice(-80).reverse().map((e) => {
    const cls = [e.kind || '', e.target === ME ? 'hit' : '', e.who === ME ? 'mine' : ''].join(' ');
    return `<li class="${cls}">${esc(e.text)}</li>`;
  }).join('');
  return `<section class="panel log"><h3>最近动态</h3><ul>${items}</ul></section>`;
}

function cardHTML(card, clickable, opts = {}) {
  const d = CARDS[card.id];
  const act = opts.act || 'play';
  const kept = opts.kept ? '<span class="kept">留</span>' : '';
  return `<div class="card cat-${d.cat} ${clickable ? 'click' : ''} ${opts.selected ? 'sel' : ''}" ${clickable ? `data-act="${act}" data-uid="${card.uid}"` : ''}>
    <div class="c-name">${d.zh}${kept}</div>
    ${card.story ? `<div class="c-story">「${esc(card.story)}」</div>` : ''}
    <div class="c-text">${card.id === 'fan_anti' && game && game.drawMode === 'refill' ? '赖在手里占位置。花 1 人点它处理掉' : d.text}</div>
  </div>`;
}

function saveHint(me) {
  if (me.money <= 0) return '';
  return `剩下的 ${me.money} 钱扣 ${CONFIG.savingsFee} 块后，存 ${Math.max(0, me.money - CONFIG.savingsFee)} 钱到下回合。`;
}

function discardHTML(me) {
  const k = me.mustDiscard;
  const hand = me.hand.map((c) => cardHTML(c, true, {
    act: 'pick-discard', selected: discardSel.has(c.uid), kept: me.keptUids.includes(c.uid),
  })).join('');
  return `<section class="panel me-panel active">
    <h3>手牌超过 ${CONFIG.handLimit} 张，选 ${k} 张弃掉</h3>
    <p class="muted small">点牌选中，再点一次取消。弃掉的牌进弃牌堆，以后还会抽到。已选 ${discardSel.size}/${k}。</p>
    <div class="hand">${hand}</div>
    <button class="big end" data-act="confirm-discard" ${discardSel.size === k ? '' : 'disabled'}>弃掉这 ${k} 张，结束回合</button>
  </section>`;
}

function meHTML(me, myTurn) {
  if (myTurn && me.mustDiscard > 0) return discardHTML(me);
  const kept = (c) => me.keptUids.includes(c.uid);
  const hand = me.hand.map((c) => cardHTML(c, myTurn, { kept: kept(c) })).join('') || '<span class="muted">手里没牌了</span>';
  const inPlay = me.inPlay.length
    ? `<div class="muted small">本回合已打出：${me.inPlay.map((c) => CARDS[c.id].zh).join('、')}</div>` : '';
  const passers = me.hand.filter((c) => c.id === 'fan_passerby').length;
  let controls = '';
  if (myTurn) {
    const sched = me.schedule ? `
      <div class="sched-box">
        <div>通告 ${scheduleText(me)}</div>
        <div class="btns">
          <button data-act="commit" data-n="1" ${me.people >= 1 ? '' : 'disabled'}>派 1 人</button>
          <button data-act="commit" data-n="${me.people}" ${me.people >= 1 ? '' : 'disabled'}>人全派上</button>
        </div>
      </div>` : '<div class="muted">本轮没有通告</div>';
    controls = `
      <div class="res"><span>钱 <b>${me.money}</b></span><span>人 <b>${me.people}</b></span>
        ${me.dataBoost ? '<span class="tag">打榜翻倍中</span>' : ''}
        ${me.fansitePending ? '<span class="tag">跟通告后站姐 +' + 2 * me.fansitePending + '</span>' : ''}</div>
      ${sched}
      ${actionsHTML(me)}
      <div class="btns">
        ${passers >= 2 ? `<button data-act="bulk" data-res="money">路人粉全换钱</button><button data-act="bulk" data-res="people">路人粉全换人</button>` : ''}
        ${game.eventIs('festival') && !me.festivalUsed ? '<button data-act="festival">粉丝节清 1 黑粉</button>' : ''}
      </div>`;
  }
  let drawHint = '';
  if (myTurn && game.drawMode === 'refill') {
    const left = me.hand.length;
    const next = Math.max(1, CONFIG.handSize - left);
    drawHint = `<p class="hint">结束回合后手牌补到 ${CONFIG.handSize} 张。现在手里 ${left} 张，会抽 ${next} 张新牌。${saveHint(me)}</p>`;
  } else if (myTurn) {
    drawHint = `<p class="hint">结束回合后再抽 ${CONFIG.handSize} 张，超过 ${CONFIG.handLimit} 张要弃牌。黑粉会自动弃掉。${saveHint(me)}</p>`;
  }
  const who = game.over ? '游戏结束' : (myTurn ? '你的回合 · 点手牌打出，再去市场买牌' : `等 ${esc(game.cur.name)} 行动…`);
  return `<section class="panel me-panel ${myTurn ? 'active' : ''}">
    <h3>${who}</h3>
    ${controls}
    <div class="hand">${hand}</div>
    ${inPlay}
    ${drawHint}
    ${myTurn ? '<button class="big end" data-act="end">结束回合</button>' : ''}
    <details><summary>我的牌组（${game.allCards(me).length} 张）</summary>${deckSummary(me)}</details>
  </section>`;
}

function actionsHTML(me) {
  const btn = (id, extra) => {
    const why = game.canAct(ME, id);
    return `<button class="act-btn" data-act="do-${id}" ${why ? 'disabled' : ''} title="${esc(why || ACTIONS[id].text)}">
      <b>${ACTIONS[id].zh}</b><small>${extra}</small></button>`;
  };
  const left = Math.max(0, CONFIG.chartFreeLimit - me.chartSpent);
  const chartNote = left > 0 ? `本回合还能花 ${left} 钱不触发限制令` : '再打就会触发限制令';
  const smalls = me.hand.filter((c) => c.id === 'mat_black_s').length;
  const liftNote = me.liftUsed ? '这回合拉踩过了' : `小黑料 + 1 人 · 手里有 ${smalls} 张小黑料`;
  const charityNote = me.charityUsed ? '这回合做过了' : `${CONFIG.charityCost} 钱 · 清 2 个黑粉 +1 热度`;
  return `<div class="actions-box">
    <div class="muted small">动作（不用牌，回合里随时做）</div>
    <div class="btns">${btn('chart', chartNote)}${btn('lift', liftNote)}${btn('charity', charityNote)}</div>
  </div>`;
}

function deckSummary(p) {
  const counts = {};
  for (const c of game.allCards(p)) counts[c.id] = (counts[c.id] || 0) + 1;
  return `<div class="small">${Object.entries(counts).map(([id, k]) => `${CARDS[id].zh} ×${k}`).join('　')}</div>
    <div class="small muted">牌库 ${p.deck.length} · 弃牌 ${p.discard.length}</div>`;
}

function marketHTML(me, myTurn) {
  const groups = [
    ['粉丝', (d) => d.cat === 'fan'],
    ['红料', (d) => d.cat === 'red'],
    ['黑料', (d) => d.cat === 'black'],
  ];
  const html = groups.map(([title, f]) => {
    const items = MARKET_ORDER.filter((id) => f(CARDS[id])).map((id) => {
      const d = CARDS[id];
      const left = game.marketCount(id);
      const can = myTurn && left > 0 && me.money >= d.cost;
      return `<button class="mk cat-${d.cat}" data-act="buy" data-id="${id}" ${can ? '' : 'disabled'}>
        <span class="mk-top"><b>${d.zh}</b><span>${d.cost} 钱</span></span>
        <span class="mk-text">${d.text}</span>
        <span class="muted small">剩 ${left}</span>
      </button>`;
    }).join('');
    return `<div class="mk-group"><h4>${title}</h4><div class="mk-grid">${items}</div></div>`;
  }).join('');
  return `<section class="panel market"><h3>市场 ${myTurn ? `<small>你有 ${me.money} 钱</small>` : ''}</h3>${html}
    <p class="hint">买的牌进弃牌堆，洗牌后才会抽到。料是一次性的，打出就没了。</p></section>`;
}

function overHTML() {
  const r = game.result;
  const winners = r.winners.map((id) => game.players[id].name).join('、');
  const iWon = r.winners.includes(ME);
  const ranked = game.players.slice().sort((a, b) => game.score(b) - game.score(a));
  return `<div class="overlay"><div class="dialog">
    <h2>${iWon ? '你赢了！' : '游戏结束'}</h2>
    <p>${esc(winners)} ${r.reason === 'top' ? '守住了顶流' : `在 ${CONFIG.maxRounds} 轮结束时咖位最高`}（第 ${r.round} 轮）</p>
    <ol>${ranked.map((p) => `<li>${esc(p.name)}${p.isAI ? `（${AI_STYLES[p.style]}）` : ''} · ${TIER_NAMES[p.tier]} · 热度 ${p.heat} · 黑粉 ${game.antiCount(p)}</li>`).join('')}</ol>
    <button class="big" data-act="restart">再来一局</button>
    <button data-act="record">看本局${RECORD_NAME}（复盘记录）</button>
    <button data-act="close-over">看看战况</button>
  </div></div>`;
}

function modalHTML() {
  return `<div class="overlay"><div class="dialog">
    <h3>${modal.title}</h3>
    <div class="opts">${modal.options.map((o, i) => `<button class="opt" data-act="pick" data-i="${i}">${o.label}${o.sub ? `<small>${o.sub}</small>` : ''}</button>`).join('')}</div>
    <button data-act="cancel">取消</button>
  </div></div>`;
}

function rulesHTML() {
  return `<div class="overlay"><div class="dialog rules">
    <h3>规则速查</h3>
    <ol>
      <li>每轮先翻一张公共事件，每家爱豆发一张通告。</li>
      <li>轮到你时，先拿底薪（二线 1 钱，一线和顶流 2 钱）。</li>
      <li>打出手牌。粉丝牌给钱或人。料照牌上写的做。</li>
      <li>不用牌也能做三个动作。打榜是花钱换热度，一回合超过 ${CONFIG.chartFreeLimit} 钱触发限制令，超出的每 1 钱吸 1 个黑粉。拉踩每回合一次，要用掉一张小黑料和 1 人。公益每回合一次，花 ${CONFIG.charityCost} 钱清 2 个黑粉，+1 热度。</li>
      <li>把人派到通告上，派够数就算跟进。同类型通告派人最多的一家额外 +2 热度。</li>
      <li>用剩下的钱去市场买牌，买到的牌进弃牌堆。</li>
      ${game.drawMode === 'refill'
    ? `<li>结束回合，打出的牌进弃牌堆，没打的牌留在手里，手牌补到 ${CONFIG.handSize} 张，至少抽 1 张。黑粉也会留在手里占位置，花 1 人点它处理掉。没用完的人作废。没花完的钱存到下回合，每回合扣 ${CONFIG.savingsFee} 块。</li>`
    : `<li>结束回合，打出的牌进弃牌堆，没打的牌留在手里，再抽 ${CONFIG.handSize} 张。抽完手牌超过 ${CONFIG.handLimit} 张，自己挑牌弃到 ${CONFIG.handLimit} 张。黑粉不能留。没用完的人作废。没花完的钱存到下回合，每回合扣 ${CONFIG.savingsFee} 块。</li>`}
      <li>热度到 10 升一级，升级后热度归 0。掉到 0 以下降一级，热度变 5。二线、一线、顶流有名额。</li>
      <li>拉踩、黑料、打榜触发限制令都会让你吸黑粉，黑粉是废牌。做公益清掉。</li>
      <li>控评组在别人回合时留在你手里，会自动挡下一张小黑料或大黑料，或者挡下拉踩里踩你的那一半。</li>
      <li>冲上顶流以后，其他每家都至少轮到一次。之后到你自己回合开始时还在顶流，就赢了。12 轮打完还没人赢，咖位最高的赢。</li>
    </ol>
    <p><button class="link" data-act="guide">看图文版玩法说明</button> · <a href="${RULES_URL}" target="_blank" rel="noopener">完整规则（GitHub）</a></p>
    <button data-act="close-rules">知道了</button>
  </div></div>`;
}

// ---------- choices before playing a card ----------

function ask(title, options, onPick) {
  modal = { title, options, onPick };
  render();
}

function rivalsOptions() {
  return game.rivals(ME).map((p) => ({
    label: esc(p.name), sub: `${TIER_NAMES[p.tier]} · 热度 ${p.heat}`, value: p.id,
  }));
}

function doPlay(uid, opts) {
  const res = game.playCard(ME, uid, opts);
  if (!res.ok) toast(res.error);
  modal = null;
  render();
}

function playFlow(uid) {
  const me = game.players[ME];
  const card = me.hand.find((c) => c.uid === uid);
  if (!card) return;
  const why = game.canPlay(ME, card);
  if (why) { toast(why); return; }
  const kind = game.needs(card.id);
  if (!kind) { doPlay(uid, {}); return; }
  if (kind === 'resource') {
    ask('路人粉', [{ label: '+1 钱', value: 'money' }, { label: '+1 人', value: 'people' }],
      (v) => doPlay(uid, { resource: v }));
  } else if (kind === 'target') {
    const single = () => ask(`${CARDS[card.id].zh}「${esc(card.story)}」放给谁？`, rivalsOptions(), (v) => doPlay(uid, { target: v }));
    if (card.id === 'mat_black_s' && game.canAct(ME, 'lift') === null) {
      ask(`小黑料「${esc(card.story)}」怎么用？`, [
        { label: '拿来拉踩', sub: '再花 1 人，踩一家 −2，捧一家 +2', value: 'lift' },
        { label: '单独放出', sub: '对家 −2', value: 'single' },
      ], (v) => (v === 'lift' ? liftFlow(uid) : single()));
    } else {
      single();
    }
  } else if (kind === 'sasaeng') {
    ask('私生要挖什么？（掷 3–6 才挖得到）', [
      { label: '小红料', sub: '给自家用', value: 'mat_red_s' },
      { label: '小黑料', sub: '扔给对家', value: 'mat_black_s' },
    ], (v) => doPlay(uid, { take: v }));
  }
}

function doAct(fn) {
  const res = fn();
  if (!res.ok) toast(res.error);
  modal = null;
  render();
}

function chartFlow() {
  const me = game.players[ME];
  const mult = me.dataBoost ? 2 : 1;
  const opts = [];
  for (let k = me.money; k >= 1; k--) {
    const over = Math.max(0, me.chartSpent + k - CONFIG.chartFreeLimit) - Math.max(0, me.chartSpent - CONFIG.chartFreeLimit);
    opts.push({ label: `花 ${k} 钱`, sub: `+${k * mult} 热度${over ? `，限制令吸 ${over} 个黑粉` : ''}`, value: k });
  }
  ask(`打榜${me.dataBoost ? '（数据粉翻倍）' : ''}`, opts, (v) => doAct(() => game.chart(ME, v)));
}

function liftFlow(uid = null) {
  ask('拉踩：先选要踩的一家', rivalsOptions(), (trash) => {
    const lifts = game.players.filter((p) => p.id !== trash).map((p) => ({
      label: p.id === ME ? `${esc(p.name)}（自家）` : esc(p.name),
      sub: p.id === ME ? '' : '捧别家等于示好', value: p.id,
    }));
    ask('再选要捧的一家', lifts, (lift) => doAct(() => game.lift(ME, { trash, lift, uid })));
  });
}

// ---------- input ----------

app.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-act]');
  if (!el) return;
  const act = el.dataset.act;
  switch (act) {
    case 'ais': setup.ais = Number(el.dataset.n); setup.name = document.getElementById('idol-name').value; render(); break;
    case 'start': startGame(); break;
    case 'mode': setup.drawMode = el.dataset.mode; setup.name = document.getElementById('idol-name').value; render(); break;
    case 'restart':
      if (game && !game.over && !confirm('放弃这局重新开始？')) return;
      clearTimeout(aiTimer); game = null; modal = null; hideOver = false; showRecord = false; render(); break;
    case 'rules': showRules = true; render(); break;
    case 'guide': showRules = false; guidePage = 0; render(); break;
    case 'guide-next': guidePage = Math.min(GUIDE.length - 1, guidePage + 1); render(); break;
    case 'guide-prev': guidePage = Math.max(0, guidePage - 1); render(); break;
    case 'guide-close': guidePage = null; render(); break;
    case 'record': if (game) { showRecord = true; render(); } break;
    case 'record-close': showRecord = false; render(); break;
    case 'record-download': downloadRecord(); break;
    case 'record-copy': copyRecord(); break;
    case 'pick-discard': {
      const uid = Number(el.dataset.uid);
      const me = game.players[ME];
      if (discardSel.has(uid)) discardSel.delete(uid);
      else if (discardSel.size < me.mustDiscard) discardSel.add(uid);
      else toast(`只要弃 ${me.mustDiscard} 张`);
      render(); break;
    }
    case 'confirm-discard': {
      const r = game.discardExcess(ME, [...discardSel]);
      if (!r.ok) { toast(r.error); return; }
      discardSel = new Set();
      runAI();
      break;
    }
    case 'close-rules': showRules = false; render(); break;
    case 'close-over': hideOver = true; render(); break;
    case 'play': playFlow(Number(el.dataset.uid)); break;
    case 'pick': { const o = modal.options[Number(el.dataset.i)]; const f = modal.onPick; modal = null; f(o.value); break; }
    case 'cancel': modal = null; render(); break;
    case 'commit': { const r = game.commitPeople(ME, Number(el.dataset.n)); if (!r.ok) toast(r.error); render(); break; }
    case 'bulk': {
      const me = game.players[ME];
      me.hand.filter((c) => c.id === 'fan_passerby').forEach((c) => game.playCard(ME, c.uid, { resource: el.dataset.res }));
      render(); break;
    }
    case 'do-chart': chartFlow(); break;
    case 'do-lift': liftFlow(); break;
    case 'do-charity': doAct(() => game.charity(ME)); break;
    case 'festival': { const r = game.festival(ME); if (!r.ok) toast(r.error); render(); break; }
    case 'buy': { const r = game.buy(ME, el.dataset.id); if (!r.ok) toast(r.error); else toast(`买了${CARDS[el.dataset.id].zh}，进了弃牌堆`); render(); break; }
    case 'end': {
      const me = game.players[ME];
      const unspent = [];
      if (me.money === 1) unspent.push('还剩 1 钱，扣掉开销就没了');
      if (me.people > 0) unspent.push(`还有 ${me.people} 人没用，会作废`);
      if (me.schedule && !game.followed(me)) unspent.push('通告还没跟');
      if (unspent.length && !confirm(`${unspent.join('，')}。确定结束回合？`)) return;
      const r = game.endTurn(ME);
      if (r.mustDiscard) { discardSel = new Set(); render(); return; }
      runAI();
      break;
    }
    default: break;
  }
});

app.addEventListener('change', (ev) => {
  if (ev.target.dataset.act === 'speed') speed = ev.target.value;
});

render();
