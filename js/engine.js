// Game rules. No DOM code here, so the same file runs in the browser and in Node.

import {
  CARDS, MARKET_ORDER, SCHEDULES, EVENTS, TIER_NAMES, TIER_CAPS, BASE_PAY, CONFIG, DRAW_MODES,
} from './data.js';

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Game {
  constructor({ players, seed = Date.now(), drawMode = 'draw5' }) {
    this.drawMode = DRAW_MODES[drawMode] ? drawMode : 'draw5';
    this.rng = makeRng(seed);
    this.n = players.length;
    this.caps = TIER_CAPS[this.n] || TIER_CAPS[4];
    this.uid = 0;
    this.log = [];
    // Turn-by-turn record for reviewing a game afterwards (see record.js).
    this.record = { rounds: [] };
    this.turnRec = null;
    this.settling = false;
    this.waitCounter = 0;
    this.over = false;
    this.result = null;

    this.players = players.map((cfg, i) => ({
      id: i,
      name: cfg.name,
      isAI: !!cfg.isAI,
      style: cfg.style || 'climber',
      tier: 0,
      heat: 0,
      deck: [], hand: [], discard: [], inPlay: [],
      money: 0, people: 0, saved: 0,
      schedule: null, committed: 0,
      dataBoost: false, fansitePending: 0, festivalUsed: false,
      chartSpent: 0, liftUsed: false, charityUsed: false,
      waitingSince: null,
      mustDiscard: 0,
      keptUids: [],
      // Rivals who have taken a turn since this idol reached 顶流.
      topWitness: [],
    }));

    // Market. Materials are piles of cards with story names; others are plain counts.
    this.supply = {};
    this.piles = {};
    for (const id of MARKET_ORDER) {
      const c = CARDS[id];
      if (c.stories) {
        const pile = [];
        for (let k = 0; k < c.market; k++) pile.push(c.stories[k % c.stories.length]);
        this.piles[id] = this.shuffle(pile);
      } else {
        this.supply[id] = c.market;
      }
    }
    this.supply.fan_anti = CARDS.fan_anti.market;

    for (const p of this.players) {
      for (const [id, k] of Object.entries(CONFIG.starter)) {
        for (let j = 0; j < k; j++) p.deck.push(this.make(id));
      }
      p.deck = this.shuffle(p.deck);
      this.draw(p, CONFIG.handSize);
    }

    this.scheduleDeck = this.shuffle(SCHEDULES.flatMap((s) => [{ ...s }, { ...s }]));
    this.scheduleDiscard = [];
    this.eventDeck = this.shuffle(EVENTS.map((e) => ({ ...e })));
    this.eventDiscard = [];

    this.round = 0;
    this.first = Math.floor(this.rng() * this.n);
    this.step = 0;
    this.current = null;
    this.event = null;
    this.startRound();
  }

  // ---------- helpers ----------

  shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  make(id, story = null) {
    this.uid += 1;
    return { uid: this.uid, id, story };
  }

  say(text, extra = {}) {
    this.log.push({ round: this.round, text, ...extra });
    const r = this.record.rounds[this.record.rounds.length - 1];
    if (this.turnRec) this.turnRec.actions.push(text);
    else if (r && this.settling) r.settle.push(text);
    else if (r && extra.kind === 'end') r.settle.push(text);
  }

  // A line for the review record only, not the on-screen feed.
  note(text) {
    if (this.turnRec) this.turnRec.actions.push(text);
  }

  label(card) {
    const d = CARDS[card.id];
    return card.story ? `${d.zh}「${card.story}」` : d.zh;
  }

  marketSnapshot() {
    return MARKET_ORDER.map((id) => ({ id, left: this.marketCount(id) }));
  }

  draw(p, k) {
    for (let i = 0; i < k; i++) {
      if (p.deck.length === 0) {
        if (p.discard.length === 0) return;
        p.deck = this.shuffle(p.discard);
        p.discard = [];
      }
      p.hand.push(p.deck.pop());
    }
  }

  allCards(p) {
    return [...p.deck, ...p.hand, ...p.discard, ...p.inPlay];
  }

  antiCount(p) {
    return this.allCards(p).filter((c) => c.id === 'fan_anti').length;
  }

  marketCount(id) {
    return this.piles[id] ? this.piles[id].length : (this.supply[id] || 0);
  }

  eventIs(id) {
    return this.event && this.event.id === id;
  }

  score(p) {
    return p.tier * 11 + p.heat;
  }

  tierCount(t) {
    return this.players.filter((p) => p.tier === t).length;
  }

  basePay(p) {
    return BASE_PAY[p.tier] + (this.eventIs('brands') ? 1 : 0);
  }

  followed(p) {
    return !!p.schedule && p.committed >= p.schedule.need;
  }

  get cur() {
    return this.players[this.current];
  }

  rivals(pid) {
    return this.players.filter((p) => p.id !== pid);
  }

  // ---------- heat and tiers ----------

  changeHeat(p, d, why) {
    if (d === 0) return;
    const before = p.heat;
    p.heat += d;
    if (why) this.say(`${p.name} ${d > 0 ? '+' : ''}${d} 热度（${why}）`, { who: p.id });
    if (p.heat >= CONFIG.heatToPromote) {
      p.heat = CONFIG.heatToPromote;
      if (before < CONFIG.heatToPromote || p.waitingSince === null) this.tryPromote(p);
    } else {
      p.waitingSince = null;
      if (p.heat < 0) {
        if (p.tier > 0) this.moveDown(p);
        else p.heat = 0;
      }
    }
  }

  tryPromote(p) {
    if (p.tier >= 3) return;
    if (this.tierCount(p.tier + 1) < this.caps[p.tier + 1]) {
      p.tier += 1;
      p.heat = CONFIG.heatAfterPromote;
      p.waitingSince = null;
      p.topWitness = [];
      const msg = p.tier === 3
        ? `★ ${p.name} 冲上顶流！其他人只剩一圈时间把他拉下来`
        : `↑ ${p.name} 升到${TIER_NAMES[p.tier]}`;
      this.say(msg, { who: p.id, kind: 'tier' });
    } else if (p.waitingSince === null) {
      this.waitCounter += 1;
      p.waitingSince = this.waitCounter;
      this.say(`${p.name} 热度满了，但${TIER_NAMES[p.tier + 1]}名额已满，只能等位`, { who: p.id });
    }
  }

  moveDown(p) {
    if (p.tier === 0) {
      p.heat = 0;
      return;
    }
    p.tier -= 1;
    p.heat = CONFIG.heatAfterDemote;
    p.waitingSince = null;
    this.say(`↓ ${p.name} 掉到${TIER_NAMES[p.tier]}`, { who: p.id, kind: 'tier' });
    this.fillSlots();
  }

  fillSlots() {
    for (;;) {
      const waiting = this.players
        .filter((q) => q.tier < 3 && q.heat >= CONFIG.heatToPromote && q.waitingSince !== null
          && this.tierCount(q.tier + 1) < this.caps[q.tier + 1])
        .sort((a, b) => a.waitingSince - b.waitingSince);
      if (waiting.length === 0) return;
      this.tryPromote(waiting[0]);
    }
  }

  gainAnti(p, k) {
    for (let i = 0; i < k; i++) {
      if (this.supply.fan_anti <= 0) return;
      this.supply.fan_anti -= 1;
      p.discard.push(this.make('fan_anti'));
    }
    if (k > 0) this.say(`${p.name} 吸了 ${k} 个黑粉`, { who: p.id });
  }

  removeAnti(p, k) {
    let removed = 0;
    for (const zone of ['hand', 'discard']) {
      while (removed < k) {
        const i = p[zone].findIndex((c) => c.id === 'fan_anti');
        if (i < 0) break;
        p[zone].splice(i, 1);
        this.supply.fan_anti += 1;
        removed += 1;
      }
    }
    return removed;
  }

  // ---------- round flow ----------

  startRound() {
    this.round += 1;
    this.step = 0;
    if (this.event) this.eventDiscard.push(this.event);
    if (this.eventDeck.length === 0) {
      this.eventDeck = this.shuffle(this.eventDiscard);
      this.eventDiscard = [];
    }
    this.event = this.eventDeck.pop();
    this.say(`—— 第 ${this.round} 轮 · 公共事件【${this.event.zh}】${this.event.text}`, { kind: 'round' });

    for (const p of this.players) {
      p.committed = 0;
      p.schedule = null;
      if (this.eventIs('offseason')) continue;
      if (this.scheduleDeck.length === 0) {
        this.scheduleDeck = this.shuffle(this.scheduleDiscard);
        this.scheduleDiscard = [];
      }
      p.schedule = this.scheduleDeck.pop();
    }
    if (!this.eventIs('offseason')) {
      this.say(`通告：${this.players.map((p) => `${p.name}·${p.schedule.zh}`).join('，')}`);
    }
    this.record.rounds.push({
      round: this.round,
      event: { ...this.event },
      schedules: this.players.map((p) => (p.schedule ? { ...p.schedule } : null)),
      turns: [],
      settle: [],
    });
    this.startTurn();
  }

  startTurn() {
    this.current = (this.first + this.step) % this.n;
    const p = this.cur;
    // An idol wins once every rival has had a turn to knock it off 顶流.
    for (const q of this.players) {
      if (q.tier === 3 && q.id !== p.id && !q.topWitness.includes(p.id)) q.topWitness.push(p.id);
    }
    if (p.tier === 3 && p.topWitness.length >= this.n - 1) {
      this.say(`★ ${p.name} 守住了顶流，赢了！`, { kind: 'end' });
      this.finish([p.id], 'top');
      return;
    }
    const saved = p.saved;
    const pay = this.basePay(p);
    p.money = saved + pay;
    p.saved = 0;
    p.people = 0;
    p.dataBoost = false;
    p.fansitePending = 0;
    p.festivalUsed = false;
    p.chartSpent = 0;
    p.liftUsed = false;
    p.charityUsed = false;
    p.inPlay = [];
    const startMoney = [saved ? `存款 ${saved} 钱` : '', pay ? `底薪 ${pay} 钱` : ''].filter(Boolean).join('，');
    this.say(`${p.name} 的回合${startMoney ? `（${startMoney}）` : ''}`, { who: p.id, kind: 'turn' });
    this.turnRec = {
      pid: p.id,
      tier: p.tier,
      heat: p.heat,
      antis: this.antiCount(p),
      deckSize: this.allCards(p).length,
      basePay: pay,
      saved,
      hand: p.hand.map((c) => ({ label: this.label(c), kept: p.keptUids.includes(c.uid) })),
      market: this.marketSnapshot(),
      actions: [],
      leftMoney: 0,
      leftPeople: 0,
      kept: [],
      discarded: [],
    };
  }

  // End of turn: played cards go to the discard pile, unplayed cards stay in
  // hand, unspent money is saved minus a fee, unspent people are lost, then draw. If the hand is now over
  // the limit, the turn waits for discardExcess() before moving on.
  endTurn(pid) {
    const p = this.players[pid];
    if (this.over || pid !== this.current) return { ok: false, error: '不是你的回合' };
    if (p.mustDiscard > 0) return { ok: false, error: `先弃 ${p.mustDiscard} 张牌` };
    p.discard.push(...p.inPlay);
    p.inPlay = [];
    if (this.drawMode === 'draw5') {
      // Anti-fans can't be kept. Holding them would take them out of the deck
      // and make them hurt less.
      p.discard.push(...p.hand.filter((c) => c.id === 'fan_anti'));
      p.hand = p.hand.filter((c) => c.id !== 'fan_anti');
    }
    // Money is saved minus a fee. People are lost.
    p.saved = Math.max(0, p.money - CONFIG.savingsFee);
    if (this.turnRec) {
      this.turnRec.leftMoney = p.money;
      this.turnRec.savedNext = p.saved;
      this.turnRec.leftPeople = p.people;
      this.turnRec.kept = p.hand.map((c) => this.label(c));
    }
    if (p.saved > 0) this.say(`${p.name} 存下 ${p.saved} 钱`, { who: p.id });
    if (p.people > 0) this.say(`${p.name} 没用完的 ${p.people} 人作废`, { who: p.id });
    const keptBefore = p.hand.map((c) => c.uid);
    p.money = 0;
    p.people = 0;
    if (this.drawMode === 'refill') {
      // Always draw at least 1, so a hand full of cards you can't play never locks up.
      this.draw(p, Math.max(1, CONFIG.handSize - p.hand.length));
      p.keptUids = keptBefore;
      this.finishTurn(p);
      return { ok: true };
    }
    this.draw(p, CONFIG.handSize);
    p.keptUids = keptBefore;
    const extra = p.hand.length - CONFIG.handLimit;
    if (extra > 0) {
      p.mustDiscard = extra;
      return { ok: true, mustDiscard: extra };
    }
    this.finishTurn(p);
    return { ok: true };
  }

  discardExcess(pid, uids) {
    const p = this.players[pid];
    if (this.over || pid !== this.current) return { ok: false, error: '不是你的回合' };
    if (p.mustDiscard <= 0) return { ok: false, error: '不需要弃牌' };
    const unique = [...new Set(uids)];
    if (unique.length !== p.mustDiscard) return { ok: false, error: `要弃 ${p.mustDiscard} 张` };
    if (!unique.every((u) => p.hand.some((c) => c.uid === u))) return { ok: false, error: '手里没有这张牌' };
    const out = p.hand.filter((c) => unique.includes(c.uid));
    p.hand = p.hand.filter((c) => !unique.includes(c.uid));
    p.discard.push(...out);
    p.mustDiscard = 0;
    p.keptUids = p.keptUids.filter((u) => !unique.includes(u));
    const names = out.map((c) => this.label(c));
    if (this.turnRec) this.turnRec.discarded = names;
    this.say(`${p.name} 手牌超过 ${CONFIG.handLimit} 张，弃掉 ${out.length} 张`, { who: p.id });
    this.finishTurn(p);
    return { ok: true };
  }

  finishTurn(p) {
    const r = this.record.rounds[this.record.rounds.length - 1];
    if (this.turnRec && r) r.turns.push(this.turnRec);
    this.turnRec = null;
    this.step += 1;
    if (this.step < this.n) {
      this.startTurn();
    } else {
      this.settle();
    }
  }

  settle() {
    this.settling = true;
    const gala = this.eventIs('gala') ? 1 : 0;
    const followers = this.players.filter((p) => this.followed(p));
    for (const p of this.players) {
      if (!p.schedule) continue;
      if (this.followed(p)) {
        this.changeHeat(p, p.schedule.heat + gala, `跟了通告「${p.schedule.zh}」`);
      } else {
        this.say(`${p.name} 没跟通告「${p.schedule.zh}」`, { who: p.id });
      }
    }
    const byType = {};
    for (const p of followers) (byType[p.schedule.type] ||= []).push(p);
    for (const [type, group] of Object.entries(byType)) {
      if (group.length < 2) continue;
      const max = Math.max(...group.map((p) => p.committed));
      const top = group.filter((p) => p.committed === max);
      if (top.length === 1) {
        this.changeHeat(top[0], 2, `${type}类通告抢赢了，派了 ${max} 人`);
      } else {
        this.say(`${type}类通告打平，没人拿到加成`);
      }
    }
    for (const p of this.players) {
      if (p.schedule) this.scheduleDiscard.push(p.schedule);
      p.schedule = null;
      p.committed = 0;
    }

    if (this.round >= CONFIG.maxRounds) {
      const ranked = this.players.slice().sort((a, b) => (b.tier - a.tier) || (b.heat - a.heat)
        || (this.antiCount(a) - this.antiCount(b)));
      const best = ranked[0];
      const winners = ranked.filter((p) => p.tier === best.tier && p.heat === best.heat
        && this.antiCount(p) === this.antiCount(best));
      this.say(`${CONFIG.maxRounds} 轮到了。${winners.map((p) => p.name).join('、')} 赢了`, { kind: 'end' });
      this.finish(winners.map((p) => p.id), 'limit');
      return;
    }
    this.settling = false;
    this.first = (this.first + 1) % this.n;
    this.startRound();
  }

  finish(ids, reason) {
    this.settling = false;
    this.turnRec = null;
    this.over = true;
    this.result = { winners: ids, reason, round: this.round };
  }

  // ---------- player actions ----------

  check(pid) {
    if (this.over) return '游戏已结束';
    if (pid !== this.current) return '不是你的回合';
    if (this.players[pid].mustDiscard > 0) return `先弃 ${this.players[pid].mustDiscard} 张牌`;
    return null;
  }

  // What a card needs the player to choose before it can be played.
  needs(cardId) {
    switch (cardId) {
      case 'fan_passerby': return 'resource';
      case 'fan_sasaeng': return 'sasaeng';
      case 'mat_black_s': case 'mat_black_m': case 'mat_black_l': return 'target';
      default: return null;
    }
  }

  canPlay(pid, card) {
    const p = this.players[pid];
    switch (card.id) {
      case 'fan_anti':
        if (this.drawMode !== 'refill') return '黑粉不能打出';
        return p.people >= 1 ? null : '处理黑粉要 1 人';
      default: return null;
    }
  }

  playCard(pid, uid, opts = {}) {
    const err = this.check(pid);
    if (err) return { ok: false, error: err };
    const p = this.players[pid];
    const i = p.hand.findIndex((c) => c.uid === uid);
    if (i < 0) return { ok: false, error: '手里没有这张牌' };
    const card = p.hand[i];
    const why = this.canPlay(pid, card);
    if (why) return { ok: false, error: why };
    const def = CARDS[card.id];
    const isMaterial = def.cat === 'black' || def.cat === 'red';

    // Validate targets first so a bad choice leaves the hand unchanged.
    if (def.cat === 'black') {
      const t = this.players[opts.target];
      if (!t || t.id === pid) return { ok: false, error: '要选一个对家' };
    }

    p.hand.splice(i, 1);
    if (card.id === 'fan_anti') {
      // Refill mode only. Spend 1 person to move it to the discard pile.
      p.people -= 1;
      p.discard.push(card);
      this.say(`${p.name} 花 1 人处理掉手里 1 个黑粉`, { who: pid });
      return { ok: true };
    }
    if (!isMaterial) p.inPlay.push(card);
    const label = card.story ? `${def.zh}「${card.story}」` : def.zh;
    if (def.cat === 'fan') {
      let how = '';
      if (card.id === 'fan_passerby') how = opts.resource === 'people' ? '，换 1 人' : '，换 1 钱';
      this.note(`打出${label}${how}`);
    }

    switch (card.id) {
      case 'fan_passerby':
        if (opts.resource === 'people') p.people += 1; else p.money += 1;
        break;
      case 'fan_spender':
        p.money += 3;
        break;
      case 'fan_data':
        p.people += 1;
        p.dataBoost = true;
        this.say(`${p.name} 打出数据粉，本回合打榜翻倍`, { who: pid });
        break;
      case 'fan_fansite':
        p.people += 1;
        if (this.followed(p)) this.changeHeat(p, 2, '站姐出图');
        else p.fansitePending += 1;
        break;
      case 'fan_bigfan':
        p.people += 1;
        this.draw(p, 2);
        this.say(`${p.name} 打出大粉，多抽 2 张`, { who: pid });
        break;
      case 'fan_squad':
        p.people += 1;
        break;
      case 'fan_sasaeng': {
        const roll = 1 + Math.floor(this.rng() * 6);
        if (roll >= 3) {
          let want = opts.take === 'mat_black_s' ? 'mat_black_s' : 'mat_red_s';
          if (this.piles[want].length === 0) want = want === 'mat_red_s' ? 'mat_black_s' : 'mat_red_s';
          if (this.piles[want].length > 0) {
            p.hand.push(this.make(want, this.piles[want].pop()));
            this.say(`${p.name} 的私生掷出 ${roll}，挖到一张${CARDS[want].zh}`, { who: pid });
          } else {
            this.say(`${p.name} 的私生掷出 ${roll}，但料已经挖空了`, { who: pid });
          }
        } else {
          this.say(`${p.name} 的私生掷出 ${roll}，被扒了！`, { who: pid });
          this.changeHeat(p, -3, '私生被扒');
          this.gainAnti(p, 1);
        }
        break;
      }
      case 'mat_black_s':
      case 'mat_black_m':
      case 'mat_black_l': {
        const t = this.players[opts.target];
        this.say(`${p.name} 放出${label}，针对 ${t.name}`, { who: pid, kind: 'attack', target: t.id });
        const antis = (card.id === 'mat_black_l' ? 2 : 1) + (this.eventIs('crackdown') ? 1 : 0);
        const squadAt = card.id === 'mat_black_l' ? -1 : t.hand.findIndex((c) => c.id === 'fan_squad');
        if (squadAt >= 0) {
          t.discard.push(t.hand.splice(squadAt, 1)[0]);
          this.say(`${t.name} 的控评组挡下了这次黑料`, { who: t.id });
        } else if (card.id === 'mat_black_l') {
          this.say(`${t.name} 塌房了！`, { who: t.id, kind: 'attack' });
          this.moveDown(t);
        } else {
          const base = card.id === 'mat_black_s' ? 2 : 4;
          const loss = base - (this.eventIs('megascandal') ? 1 : 0);
          this.changeHeat(t, -loss, `黑料「${card.story}」`);
        }
        this.gainAnti(p, antis);
        break;
      }
      case 'mat_red_s':
      case 'mat_red_m': {
        let gain = card.id === 'mat_red_s' ? 2 : 4;
        if (this.eventIs('pulled')) gain = Math.floor(gain / 2);
        this.say(`${p.name} 放出${label}`, { who: pid });
        this.changeHeat(p, gain, '红料');
        break;
      }
      case 'mat_red_l':
        this.say(`${p.name} 放出${label}！`, { who: pid });
        if (p.tier < 3) {
          if (this.tierCount(p.tier + 1) < this.caps[p.tier + 1]) {
            this.tryPromote(p);
          } else {
            this.changeHeat(p, CONFIG.heatToPromote - p.heat, '封神级，名额已满');
          }
        }
        break;
      default:
        break;
    }
    return { ok: true };
  }

  commitPeople(pid, k = 1) {
    const err = this.check(pid);
    if (err) return { ok: false, error: err };
    const p = this.players[pid];
    if (!p.schedule) return { ok: false, error: '本轮没有通告' };
    if (p.people < k || k < 1) return { ok: false, error: '人手不够' };
    const was = this.followed(p);
    p.people -= k;
    p.committed += k;
    this.note(`派 ${k} 人到通告，共派了 ${p.committed} 人`);
    if (!was && this.followed(p)) {
      this.say(`${p.name} 跟进通告「${p.schedule.zh}」`, { who: pid });
      if (p.fansitePending > 0) {
        this.changeHeat(p, 2 * p.fansitePending, '站姐出图');
        p.fansitePending = 0;
      }
    }
    return { ok: true };
  }

  buy(pid, id) {
    const err = this.check(pid);
    if (err) return { ok: false, error: err };
    const p = this.players[pid];
    const def = CARDS[id];
    if (!def || def.cost === null || !MARKET_ORDER.includes(id)) return { ok: false, error: '这张不能买' };
    if (this.marketCount(id) <= 0) return { ok: false, error: '卖完了' };
    if (p.money < def.cost) return { ok: false, error: '钱不够' };
    p.money -= def.cost;
    const story = this.piles[id] ? this.piles[id].pop() : null;
    if (!this.piles[id]) this.supply[id] -= 1;
    p.discard.push(this.make(id, story));
    this.say(`${p.name} 买了${def.zh}`, { who: pid });
    return { ok: true };
  }

  // ---------- actions (no card needed) ----------

  // Why an action can't be taken right now, or null.
  canAct(pid, action) {
    const err = this.check(pid);
    if (err) return err;
    const p = this.players[pid];
    switch (action) {
      case 'chart': return p.money >= 1 ? null : '没有钱';
      case 'lift':
        if (this.eventIs('clean')) return '清朗行动，本轮不能拉踩';
        if (p.liftUsed) return '这回合拉踩过了';
        if (!p.hand.some((c) => c.id === 'mat_black_s')) return '拉踩要一张小黑料';
        return p.people >= 1 ? null : '拉踩要 1 人';
      case 'charity':
        if (p.charityUsed) return '这回合做过公益了';
        return p.money >= CONFIG.charityCost ? null : `公益要 ${CONFIG.charityCost} 钱`;
      default: return '没有这个动作';
    }
  }

  // Money over chartFreeLimit this turn is 限制令: 1 anti-fan per coin.
  chart(pid, amount) {
    const why = this.canAct(pid, 'chart');
    if (why) return { ok: false, error: why };
    const p = this.players[pid];
    const k = Math.floor(amount);
    if (!(k >= 1)) return { ok: false, error: '至少花 1 钱' };
    if (k > p.money) return { ok: false, error: '钱不够' };
    const over = (spent) => Math.max(0, spent - CONFIG.chartFreeLimit);
    const antis = over(p.chartSpent + k) - over(p.chartSpent);
    p.money -= k;
    p.chartSpent += k;
    const gain = k * (p.dataBoost ? 2 : 1);
    this.changeHeat(p, gain, `打榜花 ${k} 钱${p.dataBoost ? '，数据粉翻倍' : ''}`);
    if (antis > 0) {
      this.say(`${p.name} 这回合打榜花了 ${p.chartSpent} 钱，触发限制令`, { who: pid });
      this.gainAnti(p, antis);
    }
    return { ok: true };
  }

  // Uses up one 小黑料 from hand and 1 person. 控评组 blocks the trash half only.
  lift(pid, { trash, lift, uid } = {}) {
    const why = this.canAct(pid, 'lift');
    if (why) return { ok: false, error: why };
    const p = this.players[pid];
    const t = this.players[trash];
    const l = this.players[lift];
    if (!t || t.id === pid) return { ok: false, error: '要选一家对家来踩' };
    if (!l) return { ok: false, error: '要选一家来捧' };
    let i = uid != null ? p.hand.findIndex((c) => c.uid === uid && c.id === 'mat_black_s') : -1;
    if (i < 0) i = p.hand.findIndex((c) => c.id === 'mat_black_s');
    const card = p.hand.splice(i, 1)[0];
    p.people -= 1;
    p.liftUsed = true;
    this.say(`${p.name} 拿小黑料「${card.story}」拉踩：踩 ${t.name}，捧 ${l.name}`, { who: pid, kind: 'attack', target: t.id });
    const squadAt = t.hand.findIndex((c) => c.id === 'fan_squad');
    if (squadAt >= 0) {
      t.discard.push(t.hand.splice(squadAt, 1)[0]);
      this.say(`${t.name} 的控评组挡下了踩的那一半`, { who: t.id });
    } else {
      this.changeHeat(t, -(2 - (this.eventIs('megascandal') ? 1 : 0)), `被 ${p.name} 踩`);
    }
    this.changeHeat(l, 2, l.id === pid ? '自捧' : `被 ${p.name} 捧`);
    this.gainAnti(p, 1 + (this.eventIs('crackdown') ? 1 : 0));
    return { ok: true };
  }

  charity(pid) {
    const why = this.canAct(pid, 'charity');
    if (why) return { ok: false, error: why };
    const p = this.players[pid];
    p.money -= CONFIG.charityCost;
    p.charityUsed = true;
    const k = this.removeAnti(p, 2);
    this.say(`${p.name} 做公益（花 ${CONFIG.charityCost} 钱），清掉 ${k} 个黑粉`, { who: pid });
    this.changeHeat(p, 1, '公益');
    return { ok: true };
  }

  festival(pid) {
    const err = this.check(pid);
    if (err) return { ok: false, error: err };
    const p = this.players[pid];
    if (!this.eventIs('festival')) return { ok: false, error: '不是粉丝节' };
    if (p.festivalUsed) return { ok: false, error: '本回合用过了' };
    if (this.removeAnti(p, 1) === 0) return { ok: false, error: '没有黑粉可清' };
    p.festivalUsed = true;
    this.say(`${p.name} 借粉丝节清掉 1 个黑粉`, { who: pid });
    return { ok: true };
  }
}
