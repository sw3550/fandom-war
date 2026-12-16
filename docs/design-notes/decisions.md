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

21. **Each game produces a review record, called 超话考古.** 考古 is fan slang for digging through old posts. The record lists every turn with the hand, money, market, and every choice made. It can be downloaded as a Markdown file for playtest notes. The name is set in one place in `js/record.js`.

22. **The start screen has a 7-page how-to-play guide.** The rules quick reference was too short for a first game.
