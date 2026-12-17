# Design decisions

A log of what was decided and the reason. Add new entries at the bottom.

## v0.1

1. **Players are fan leaders (粉头), not idols, not agents.** The game is about how fans are organized and mobilized. Playing as an idol would make fans into soldiers. Playing as an agent would turn it into a management game. A fan leader sits in between and matches the link between fandom and political mobilization.

2. **One player, one idol. Everyone is a rival.** Players fight each other directly. Alliances are informal and can break at any time, like the Three Kingdoms.

3. **The goal is status (咖位), with limited slots near the top.** If everyone could rise together, there would be little reason to fight. Limited slots force players to pull each other down.

4. **Heat (热度) is the progress bar inside a tier.** We picked 热度 over 流量 because 流量 already means a type of star in fan talk. Heat rises and falls, which fits scandals well.

5. **Deck-building (构筑) is the core engine.** Your deck is your fan club. You start with weak passerby fans and recruit better ones over time. Cards give resources only on the turn you play them. This fits the idea that fans are not always available.

6. **Two resources, money (钱) and people (人).** These are the two things fan groups really use.

7. **The idol's work comes from schedule cards, not player choice.** Fans react to what the idol is doing. This keeps players in the fan role.

8. **Attacks draw anti-fans into your own deck.** In real fandom, attacking rivals often brings hate back on your own idol. This also stops players from attacking every turn without a cost.

9. **Charity (公益) clears anti-fans.** It costs money, so players must choose between charity and chart voting.

10. **Comment control (控评) is a fan card, not an action.** This removed a duplicate.

11. **Leaking scandals is done by playing a black material.** No separate action is needed.

12. **Reporting (举报) was dropped.** It wiped out a whole turn for the target, which felt unfair. Two ways to attack (black materials and lift-and-trash) are enough for v1.

13. **Materials come in three strength tiers.** A tax scandal should hurt more than being rude on set.

14. **The game ends when someone holds the top tier at the end of a round, or after 12 rounds.** Finishing the round gives others a chance to gang up on the leader. The round limit stops endless mutual blocking.

15. **All idols are the same gender in v1.** Cross-gender clashes (co-stars, dating rumors) are saved for an expansion.

## v0.2 (digital prototype)

16. **The top idol wins only after every rival has had a turn.** In v0.1 the game ended at the end of the round. An idol that reached 顶流 during schedule settlement could then win before anyone could respond. Now every rival gets at least one turn to pull it down.

17. **Heat resets to 0 after moving up (was 3).** In AI test games with the old number, games ended in about 6.6 rounds with about 3 attacks per game. With 0, games last about 10 rounds with about 8 attacks per game. That leaves more room for fighting.

18. **In the digital version, Comment Squad blocks automatically.** If a Comment Squad is in your hand when a small or big scandal hits you, it is used at once. This saves a pop-up during AI turns.

## v0.3

19. **Unplayed cards stay in your hand, with a hand limit of 7.** Before this, the whole hand was discarded at the end of every turn. Players wanted a way to save up. Saving money was considered and dropped, because a player could skip buying for several turns and then make one huge play, and the leader would snowball. Keeping cards does the same job with less risk. A held scandal can wait for the right moment, which fits the idea that the fan leader decides when to leak. Money and people are still lost at the end of the turn, so decision 5 still holds for them. After drawing 5, a player with more than 7 cards discards down to 7. The number 7 is a first guess.

20. **Anti-fans cannot be kept.** A player could otherwise hold anti-fans in hand forever. They would then never be drawn again, and attacks would cost less than intended.

21. **Each game produces a review record, called 动态.** It was first called 超话考古 (考古 is fan slang for digging through old posts), but that name felt odd. The side panel that shows the latest events is now called 最近动态. The record lists every turn with the hand, money, market, and every choice made. It can be downloaded as a Markdown file for playtest notes. The name is set in one place in `js/record.js`.

22. **The start screen has a 7-page how-to-play guide.** The rules quick reference was too short for a first game.

## v0.4

23. **Two ways to draw are being tested side by side.** Making anti-fans leave the hand at the end of the turn (decision 20) felt wrong. In real fandom, anti-fans do not go away by themselves. The idea came from Slimed in Slay the Spire, a junk card that costs energy to get rid of. Here people (人) play the part of energy. The goal is for anti-fans to take up draw slots. That only works if drawing fills the hand up to a number. Drawing a fixed 5 cards does not do it. So there are now two modes, chosen on the start screen.
    - **每回合抽 5 张.** Draw 5, hand limit 7, anti-fans leave the hand at the end of the turn. Keeping cards is free.
    - **补到 5 张.** Fill the hand up to 5. Anti-fans stay and block draws until you spend 1 person each. Keeping any card costs one new card.
    Sanguosha (三国杀) has no junk cards in hand. Its closest effect is 兵粮寸断, which skips the draw phase.

24. **In 补到 5 张, you always draw at least 1 card.** Without this, a hand full of cards you cannot play (for example 5 anti-fans and no people) would never change.

AI test numbers, 500 games each, 4 players

| | 抽 5 张 | 补到 5 张 |
|---|---|---|
| Average rounds | 9.6 | 9.5 |
| Games ended by 顶流 | 90% | 95% |
| Attacks per game | 6.7 | 4.6 |
| Anti-fans handled with people, per game | 0 | 1.7 |
| Win rate, climber / fighter / builder | 1.37 / 1.00 / 0.62 | 1.57 / 0.99 / 0.44 |

With 3 players, attacks drop from 3.7 to 2.5 per game. Attacking costs more in 补到 5 张, as intended. The builder AI does worse, probably because it holds cards it will not play and draws fewer new ones.

## v0.5

25. **The review record is now called 动态.** 超话考古 felt odd. The side panel with the latest events is renamed 最近动态 so the two don't share a name.

26. **Unspent money is saved, minus 1 per turn.** Players wanted money to carry over. Decision 19 warned that saving lets a player sit out several turns and then make one huge play. The fee of 1 per turn (后援会开销) makes long saving cost something, and 1 coin left over is simply lost. People are still lost at the end of the turn. This changes decision 5 for money. Keeping cards in hand (decision 19) and both draw modes (decision 23) stay as they are.

    The AI now saves when the card it wants most costs 5 or more and it can afford it next turn after the fee. This saving rule is a guess. Without it, the AI never left more than 1 coin, and the new rule changed nothing in the simulator.

    AI test numbers with saving, 500 games each, 4 players

    | | 抽 5 张 | 补到 5 张 |
    |---|---|---|
    | Average rounds | 9.2 (was 9.6) | 9.0 (was 9.5) |
    | Attacks per game | 4.3 (was 6.7) | 2.8 (was 4.6) |
    | Win rate, climber / fighter / builder | 1.50 / 0.91 / 0.59 | 1.73 / 0.92 / 0.35 |

    塌房级 is now bought about once every two games (it was almost never bought). Attacks drop because the AI skips cheap black materials while it saves. These numbers say more about the AI's saving rule than about the money rule itself.

## v0.6

27. **The starting deck is 8 Passerby Fans, with no 打榜.** After a test game, the 打榜 cards in the starting deck felt like a copy of the 打榜 sold in the market. Taking them out also means every card in the opening hand gives money or people, which helps the goal set for v0.5. In the first rounds a player should be able to take a small schedule and still buy a cheap card. 打榜 stays in the market (10 copies, cost 2).

    AI test numbers, 500 games, 4 players, 抽 5 张

    | | Before | After |
    |---|---|---|
    | Average rounds | 9.2 | 11.9 |
    | Games ended by 顶流 | 95% | 14% |
    | Cards bought per game | 11 | 36 |
    | Heat from 打榜 per game | 48 | 0 |
    | Attacks per game | 4.3 | 12.8 |
    | Win rate, climber / fighter / builder | 1.50 / 0.91 / 0.59 | 1.31 / 0.56 / 1.13 |

    补到 5 张 gives almost the same numbers. A 10-card deck of 路人粉 was also tested and was no different from 8.

    The economy now turns. Players buy three times as many cards, and fighting goes up a lot. But 打榜 was the main source of heat. The AI almost never buys it from the market, so heat now comes only from schedules and red materials, and most games run out at round 12 before anyone holds 顶流. Open question: should games be allowed to run long, or should heat come faster in another way?

## v0.7

28. **打榜, 拉踩 and 公益 are actions, not cards.** In a test game the player bought 打榜 from the market and expected it to give heat at once, with 数据粉 doubling it. That is how 打榜 should work. Once 打榜 was an action, the other two action cards were moved as well, so a turn now has one menu of actions (follow the schedule, buy, 打榜, 拉踩, 公益) and the deck holds only fans and materials. Each action got its own limit, because without cards nothing else limits them.

    - **打榜** has no cap, but spending more than 3 coins on it in one turn triggers 限制令. Each coin over 3 gives 1 anti-fan. Passers-by think the fans are buying the charts.
    - **拉踩** is once per turn and uses up one 小黑料 from hand plus 1 person. It gives 1 anti-fan in total. Only 小黑料 can be used. 大黑料 was considered (−4 and +2 in one action) and rejected because it would make one action swing 6 heat. 控评组 blocks the trash half. The lift still happens. 行业大瓜 and 平台整顿 apply to 拉踩 the same way as to black materials.
    - **公益** is once per turn and costs 3 money (was 2). It still removes up to 2 anti-fans and gives 1 heat. The once-per-turn limit is a first try.
    - Needing a 小黑料 for 拉踩 gives people a reason to buy black materials, which players had stopped doing. The market now has 16 小黑料. With 12, the AI emptied the pile in most games.

    AI test numbers, 500 games each, 4 players

    | | 抽 5 张 | 补到 5 张 |
    |---|---|---|
    | Average rounds | 9.9 | 9.8 |
    | Games ended by 顶流 | 91% | 95% |
    | Attacks per game | 11.4 | 10.6 |
    | Win rate, climber / fighter / builder | 1.49 / 0.72 / 0.79 | 1.73 / 0.68 / 0.59 |

    Per game in 抽 5 张, across all 4 players: about 18 打榜 actions giving 43 heat, 限制令 about once, 8 拉踩, 5 公益. Cards bought per game is about 17, and 14 of those are 小黑料. The AI spends most of its money on 打榜 and buys few fans. A free 打榜 at 1 heat per coin may beat building the deck. This needs a human test. The AI rules for the new actions are guesses (non-climbers buy before they chart, and everyone charts past 3 coins only when that reaches the next tier).

