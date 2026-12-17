// Card data and game constants.
// Keep in sync with docs/data/cards.csv and docs/cards/*.md.

export const TIER_NAMES = ['三线', '二线', '一线', '顶流'];

// Slots per tier by player count. Index 0 is 三线 (no limit).
export const TIER_CAPS = {
  3: [Infinity, 2, 1, 1],
  4: [Infinity, 3, 2, 1],
  5: [Infinity, 3, 2, 1],
};

// Money each idol's fans get at the start of their turn, by tier.
export const BASE_PAY = [0, 1, 2, 2];

export const CONFIG = {
  handSize: 5,
  // Unplayed cards stay in hand. After drawing at the end of a turn,
  // a player with more than this many cards discards down to it.
  handLimit: 7,
  // Unspent money is saved for your next turn, minus this much (后援会开销).
  savingsFee: 1,
  // 打榜 is an action. Spending more than this in one turn triggers 限制令:
  // 1 anti-fan for each coin over it.
  chartFreeLimit: 3,
  charityCost: 3,
  heatToPromote: 10,
  heatAfterPromote: 0,
  heatAfterDemote: 5,
  maxRounds: 12,
  starter: { fan_passerby: 8 },
};

// cat: fan | anti | black | red
// market: how many copies are in the market at the start
export const CARDS = {
  fan_passerby: { zh: '路人粉', en: 'Passerby Fan', cat: 'fan', cost: null, market: 0,
    text: '+1 钱 或 +1 人（二选一）' },
  fan_spender: { zh: '氪金粉', en: 'Big Spender', cat: 'fan', cost: 5, market: 8,
    text: '+3 钱' },
  fan_data: { zh: '数据粉', en: 'Data Fan', cat: 'fan', cost: 3, market: 8,
    text: '+1 人。本回合打榜的热度翻倍' },
  fan_fansite: { zh: '站姐', en: 'Fansite Master', cat: 'fan', cost: 4, market: 8,
    text: '+1 人。本回合跟了通告就 +2 热度' },
  fan_bigfan: { zh: '大粉', en: 'Big Fan', cat: 'fan', cost: 5, market: 8,
    text: '+1 人，再抽 2 张牌' },
  fan_squad: { zh: '控评组', en: 'Comment Squad', cat: 'fan', cost: 3, market: 8,
    text: '+1 人。别人回合时它在你手里，会自动挡下一张小黑料或大黑料，或者挡下拉踩里踩你的那一半' },
  fan_sasaeng: { zh: '私生', en: 'Sasaeng', cat: 'fan', cost: 2, market: 6,
    text: '掷骰。3–6 免费拿一张小红料或小黑料进手牌。1–2 被扒，−3 热度并吸 1 黑粉' },
  fan_anti: { zh: '黑粉', en: 'Anti-fan', cat: 'anti', cost: null, market: 30,
    text: '没有用，只占位置。做公益清掉' },

  mat_black_s: { zh: '小黑料', en: 'Small Scandal', cat: 'black', cost: 2, market: 16,
    stories: ['耍大牌', '迟到早退', '营业敷衍', '黑历史照片'],
    text: '一次性。对家 −2 热度。你吸 1 黑粉。拉踩要用掉一张小黑料' },
  mat_black_m: { zh: '大黑料', en: 'Big Scandal', cat: 'black', cost: 5, market: 6,
    stories: ['恋爱实锤', '抄袭', '学历造假', '霸凌传闻'],
    text: '一次性。对家 −4 热度。你吸 1 黑粉' },
  mat_black_l: { zh: '塌房级', en: 'Career-ending Scandal', cat: 'black', cost: 8, market: 2,
    stories: ['偷税漏税', '阴阳合同'],
    text: '一次性。对家直接掉一级咖位，控评挡不住。你吸 2 黑粉' },
  mat_red_s: { zh: '小红料', en: 'Small Buzz', cat: 'red', cost: 2, market: 8,
    stories: ['机场图出圈', '宠粉福利', '路透神图', '真情流露'],
    text: '一次性。自家 +2 热度' },
  mat_red_m: { zh: '大红料', en: 'Big Buzz', cat: 'red', cost: 5, market: 6,
    stories: ['好剧开播', '大牌代言官宣', '综艺名场面', '舞台直拍爆火'],
    text: '一次性。自家 +4 热度' },
  mat_red_l: { zh: '封神级', en: 'Legendary Moment', cat: 'red', cost: 8, market: 2,
    stories: ['拿下大奖', '春晚出圈'],
    text: '一次性。自家立刻升一级咖位。名额满了就热度直接到 10' },
};

// Order the market is shown in.
export const MARKET_ORDER = [
  'fan_spender', 'fan_data', 'fan_fansite', 'fan_bigfan', 'fan_squad', 'fan_sasaeng',
  'mat_red_s', 'mat_red_m', 'mat_red_l',
  'mat_black_s', 'mat_black_m', 'mat_black_l',
];

// Things you can do on your turn without a card.
export const ACTIONS = {
  chart: { zh: '打榜', text: `花钱换热度，每 1 钱 +1 热度，数据粉让它翻倍。一回合打榜超过 ${CONFIG.chartFreeLimit} 钱会触发限制令，超出的每 1 钱吸 1 个黑粉` },
  lift: { zh: '拉踩', text: '每回合一次。用掉一张小黑料和 1 人，踩一家对家 −2 热度，捧一家 +2 热度（可以捧自家）。你吸 1 个黑粉' },
  charity: { zh: '公益', text: `每回合一次。花 ${CONFIG.charityCost} 钱，清掉手牌和弃牌堆里最多 2 个黑粉，自家 +1 热度` },
};

// Two copies of each are put in the schedule deck.
export const SCHEDULES = [
  { id: 'drama1', zh: '网剧上线', type: '剧', need: 1, heat: 2 },
  { id: 'drama2', zh: '卫视剧播出', type: '剧', need: 2, heat: 3 },
  { id: 'drama3', zh: '爆款大剧', type: '剧', need: 3, heat: 4 },
  { id: 'var1', zh: '综艺飞行嘉宾', type: '综艺', need: 1, heat: 2 },
  { id: 'var2', zh: '综艺常驻', type: '综艺', need: 2, heat: 3 },
  { id: 'var3', zh: '王牌综艺', type: '综艺', need: 3, heat: 4 },
  { id: 'music1', zh: '打歌舞台', type: '音乐', need: 1, heat: 2 },
  { id: 'music2', zh: '新歌发布', type: '音乐', need: 2, heat: 3 },
  { id: 'music3', zh: '个人演唱会', type: '音乐', need: 3, heat: 4 },
  { id: 'brand1', zh: '小品牌代言', type: '代言', need: 1, heat: 2 },
  { id: 'brand2', zh: '大牌代言', type: '代言', need: 2, heat: 3 },
  { id: 'brand3', zh: '奢牌全球代言人', type: '代言', need: 3, heat: 4 },
];

export const EVENTS = [
  { id: 'crackdown', zh: '平台整顿', text: '本轮每次拉踩、每张黑料，多吸 1 黑粉' },
  { id: 'pulled', zh: '热搜被撤', text: '本轮红料热度减半（向下取整），封神级不受影响' },
  { id: 'megascandal', zh: '行业大瓜', text: '大家都去吃别的瓜了。本轮黑料少扣 1 热度' },
  { id: 'clean', zh: '清朗行动', text: '本轮不能拉踩' },
  { id: 'gala', zh: '年度盛典', text: '本轮跟了的通告多给 1 热度' },
  { id: 'offseason', zh: '淡季', text: '本轮没有通告' },
  { id: 'brands', zh: '品牌回暖', text: '本轮每家底薪 +1 钱' },
  { id: 'festival', zh: '粉丝节', text: '本轮你的回合里，可以免费清掉 1 张黑粉' },
];

// Two ways to draw at the end of a turn. Both are being playtested.
//   draw5   draw 5 new cards, then discard down to handLimit. Anti-fans can't be kept.
//   refill  draw until you hold handSize. Anti-fans stay in hand until handled
//           (1 person each) or cleared by charity.
export const DRAW_MODES = {
  draw5: { zh: '每回合抽 5 张', short: '抽 5 张，手牌上限 7，黑粉回合结束自动弃掉' },
  refill: { zh: '补到 5 张', short: '手牌补到 5 张（至少抽 1 张），黑粉赖在手里占位置，花 1 人才能处理掉' },
};

export const AI_STYLES = {
  climber: '冲榜型',
  fighter: '搞事型',
  builder: '囤卡型',
};
