# Fandom War (粉圈战争, working title)

A deck-building card game about rival fan groups. Each player runs the fan club of one idol. You recruit fans, push your idol up the charts, and drag rival idols down. The idol with the highest status (咖位) wins.

The game treats fandom as a form of political mobilization. Players are fan leaders (粉头). They organize people, assign tasks, set the message, and pick the enemy. Alliances form and break as the game goes on.

**Status** v0.2. A playable web version against AI opponents. All numbers are placeholders for playtesting.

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
│   └── ui.js           draws the screen and handles clicks
├── tools/
│   └── simulate.js     runs many AI-only games and prints summary numbers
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
```

It needs Node 18 or newer. It prints average game length, how games ended, win rate by AI style and by seat, and average attacks per game.

## Current test numbers (v0.2, 4 AI players, 400 games)

- Average game length is about 10 rounds
- About 80% of games end with someone holding 顶流. The rest hit the 12-round limit
- About 8 attacks per game
- The climber AI wins most often. This may mean chart voting is too strong, or it may only mean the other AIs play badly

## Differences from the paper rules

- Comment Squad blocks automatically if it is in your hand.
- The AI never lifts a rival with Lift-and-Trash. It always lifts itself.
