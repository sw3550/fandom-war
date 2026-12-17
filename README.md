# Fandom War (粉圈战争, working title)

A deck-building card game about rival fan groups. Each player runs the fan club of one idol. You recruit fans, push your idol up the charts, and drag rival idols down. The idol with the highest status (咖位) wins.

The game treats fandom as a form of political mobilization. Players are fan leaders (粉头). They organize people, assign tasks, set the message, and pick the enemy. Alliances form and break as the game goes on.

**Status** v0.7. A playable web version against AI opponents. All numbers are placeholders for playtesting.

New in v0.7

- 打榜, 拉踩 and 公益 are actions, not cards. Anyone can take them on their turn without a card. They are no longer sold in the market. See `docs/cards/actions.md`.
- 打榜 past 3 coins in one turn triggers 限制令. Each extra coin gives 1 anti-fan.
- 拉踩 is once per turn and uses up one 小黑料 from your hand plus 1 person. 控评组 blocks only the trash half.
- 公益 is once per turn and costs 3 money.
- The market has 16 小黑料 (was 8).

New in v0.6

- The starting deck is 8 Passerby Fans. The 2 Chart Voting (打榜) cards are gone, because 打榜 is already sold in the market.

New in v0.5

- Unspent money is saved for your next turn, minus 1 coin per turn. People are still lost.
- The review record is now called **动态**. The side panel of latest events is called 最近动态.

New in v0.4

- Two ways to draw, chosen on the start screen. **每回合抽 5 张** draws 5 cards with a hand limit of 7. **补到 5 张** fills the hand up to 5, and anti-fans stay in your hand until you spend 1 person on each. See `docs/rules/03-round-flow.md` and decision 23.

New in v0.3

- Unplayed cards stay in your hand. After drawing at the end of your turn, discard down to 7 cards. Anti-fans cannot be kept.
- A how-to-play guide on the start screen (第一次玩？先看怎么玩).
- **动态** (first called 超话考古), a review record of the whole game. It lists every turn of every player, with the hand, money, market and each choice. Open it from the top bar or the end screen and download it as a `.md` file.

## Play

Open `index.html` through a web server. Opening the file directly from disk will not work, because the code uses JavaScript modules.

- **Online** Turn on GitHub Pages for this repo (Settings → Pages → Deploy from branch → `main` / root). The game will then be at `https://sw3550.github.io/fandom-war/`.
- **On your own computer** Run `python3 -m http.server` in this folder, then open `http://localhost:8000`.

You play one idol against 2 to 4 AI idols. The game screen is in Chinese.

## Repo layout

```
fandom-war/
├── index.html          the game page
├── css/style.css       look and layout (phone and computer)
├── js/
│   ├── data.js         every card, schedule, event and number
│   ├── engine.js       the rules (no screen code, runs in Node too)
│   ├── ai.js           AI opponents
│   ├── record.js       builds the 动态 review record
│   ├── guide.js        the how-to-play pages
│   └── ui.js           draws the screen and handles clicks
├── tools/
│   ├── simulate.js     runs many AI-only games and prints summary numbers
│   └── record-sample.js  prints the review record of one AI-only game
└── docs/
    ├── rules/          the full rules, in order
    ├── cards/          every card with cost and effect
    ├── data/cards.csv  every card in one table
    └── design-notes/   decisions, ideas set aside, playtest log template
```

## Changing the game

- **Card numbers** Edit `js/data.js`. Update `docs/cards/` and `docs/data/cards.csv` to match.
- **Rules** Edit `js/engine.js`. Update `docs/rules/` to match.
- **AI behavior** Edit `js/ai.js`. There are three AI styles. 冲榜型 (climber) pushes heat. 搞事型 (fighter) buys scandals and attacks. 囤卡型 (builder) buys strong fans early.

After a change, run the simulator to check that games still end and nothing breaks.

```
node tools/simulate.js 500 4
node tools/simulate.js 500 4 refill
```

The last argument picks the draw mode, `draw5` (the default) or `refill`.

It needs Node 18 or newer. It prints average game length, how games ended, win rate by AI style and by seat, and average attacks per game.

To see what a review record looks like without playing, run `node tools/record-sample.js 1 4 refill > sample.md`.

## Current test numbers (v0.3 rules with 抽 5 张, 4 AI players, 400 games)

For the 补到 5 张 numbers, see decision 23 in `docs/design-notes/decisions.md`.

- Average game length is about 9.7 rounds (v0.2 was about 10.3)
- About 89% of games end with someone holding 顶流 (v0.2 was about 80%). The rest hit the 12-round limit
- About 7 attacks per game (v0.2 was about 8)
- The climber AI still wins most often, but less than before. This may mean chart voting is too strong, or it may only mean the other AIs play badly
- The AI plays almost every card it can, so it rarely holds cards or hits the hand limit. These numbers say little about how the hand limit feels for a human player

## Differences from the paper rules

- Comment Squad blocks automatically if it is in your hand.
- The AI never lifts a rival with Lift-and-Trash. It always lifts itself.
- When the AI must discard, it throws away its weakest cards first (anti-fans, then passerby fans, then chart voting).
