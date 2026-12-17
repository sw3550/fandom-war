# Actions (动作)

Since v0.7, Chart Voting, Lift-and-Trash and Charity are not cards. They are actions any player can take on their own turn without a card, like following a schedule or buying from the market. They are not sold in the market.

| Action | 中文 | Cost | Limit | Effect |
|---|---|---|---|---|
| Chart Voting | 打榜 | Any amount of money | None, but see 限制令 | Gain 1 heat for each coin. Data Fan doubles it this turn. |
| Lift-and-Trash | 拉踩 | One 小黑料 from your hand, and 1 person | Once per turn | One rival loses 2 heat. Any one idol gains 2 heat (your own is allowed). You gain 1 anti-fan. |
| Charity | 公益 | 3 money | Once per turn | Remove up to 2 anti-fans from your hand or discard pile from the game. Gain 1 heat. |

## 限制令 (chart restriction order)

Chart voting is free up to 3 coins in one turn. Every coin past 3 in the same turn gives you 1 anti-fan. Spending 4 coins gives 1 anti-fan, 6 coins gives 3. Passers-by think your fans are buying the charts.

## Lift-and-Trash details

- The 小黑料 used for 拉踩 leaves the game, like any played material.
- 拉踩 gives 1 anti-fan in total, not 1 for the 小黑料 and 1 more for the lift.
- Only 小黑料 can be used. 大黑料 and 塌房级 are played on their own.
- Comment Squad (控评组) blocks the trash half. The rival loses no heat. The lifted idol still gains 2 heat, and you still pay the 小黑料 and the person and gain the anti-fan.
- 行业大瓜 makes the trash half take 1 less heat. 平台整顿 adds 1 anti-fan. 清朗行动 forbids 拉踩.

## Notes

- 打榜 turns money into heat. Money spent here cannot buy new cards, so each turn is a choice between growing now and growing later.
- 拉踩 always touches two idols. Most players will lift their own. Lifting a rival is a public signal of friendship. A rule for what the lifted rival owes in return is in `design-notes/parking-lot.md`.
- 公益 is the only way to clear anti-fans for good. It competes with 打榜 for the same money.
- Controlling comments (控评) is not an action. The Comment Squad fan card does that job.
- Reporting (举报) was dropped from this version. See `design-notes/decisions.md`.
