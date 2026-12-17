# 1. Overview

## The idea

Each player is the leader of one idol's fan club. The idol does not act on their own. Each round the idol gets a schedule (通告), and the fans decide how hard to push it. Fans also spend money on chart voting, leak good news about their own idol, and leak scandals about rivals.

Attacking rivals has a cost. Every attack draws anti-fans (黑粉) into your own deck. The harder you fight, the more your own deck clogs up.

## Goal

Raise your idol's status (咖位). Status has four tiers. The top tier holds only one idol. If your idol is at the top at the end of a round, you win.

## Glossary

| English | 中文 | Meaning in the game |
|---|---|---|
| Status | 咖位 | Your idol's tier. This is what you are trying to raise. |
| Heat | 热度 | Progress bar inside a tier. Reach 10 to move up. Drop below 0 to move down. |
| Money | 钱 | Spent on buying cards, chart voting, and charity. |
| People | 人 | Fans who show up to do work. Spent on following schedules and on lift-and-trash. |
| Schedule | 通告 | The idol's job this round (a drama, a show, a concert, an endorsement). |
| Material | 料 | News about an idol. Red (红料) helps. Black (黑料) hurts. |
| Anti-fan | 黑粉 | A dead card that clogs your deck. You get one each time you attack. |
| Fan leader | 粉头 | What each player is. |

## Card types

1. **Fan cards (粉丝牌)** give you money or people, and some have extra effects.
2. **Materials (料)** are one-shot red or black news. Once played they leave the game.

Chart voting (打榜), lift-and-trash (拉踩) and charity (公益) are **actions**, not cards. Any player can take them on their turn. See `cards/actions.md`.
4. **Schedule cards (通告牌)** are dealt to each idol every round.
5. **Public events (公共事件)** change the rules for one round.

Fan cards and materials go into your deck. Schedules and public events come from shared decks on the table.

## Components (first prototype)

- Fan cards and materials (see `cards/`)
- 12 schedule cards, 8 public event cards
- One idol card per player (just a name and a color)
- A status board with four tiers and slots (see `04-heat-and-tiers.md`)
- A heat track 0–10 for each player
- People tokens (about 30) and money tokens (about 30)
- One six-sided die
- A round counter (1–12)
