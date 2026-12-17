# 3. Round flow

A round has four phases. The first player changes every round.

## Phase 1. Public event (公共事件)

Flip the top public event card. Its effect lasts until the end of this round.

## Phase 2. Schedules (通告)

Deal one schedule card face up to each idol. Each card shows a type (drama, variety show, music, or endorsement), how many people it needs, and how much heat it gives.

## Phase 3. Player turns

Starting with the first player and going clockwise, each player takes one full turn.

1. **Base pay.** Take money tokens by your tier. 三线 gets 0, 二线 gets 1, 一线 gets 2. Add any money you saved last turn.
2. **Play cards.** Play cards from your hand in any order.
   - Fan cards add money or people for this turn.
   - Materials do what they say.
   - **Actions.** Any time in your turn you may chart vote (打榜), lift-and-trash (拉踩, once per turn, uses a 小黑料 and 1 person) and do charity (公益, once per turn, 3 money). Chart voting past 3 coins in a turn gives anti-fans (限制令). See `cards/actions.md`.
   - To follow your schedule, place people tokens on your schedule card. You need at least the number it shows. You may place extra people. Extra people help you win the schedule contest in Phase 4.
3. **Buy cards.** Spend any money you have left to buy cards from the market. You may buy as many as you can pay for. Bought cards go to your discard pile.
4. **Clean up.** Put all played cards in your discard pile. Materials you played leave the game instead.
   - **Unspent money is saved** for your next turn, minus 1 (the fan club's running costs). Unspent people are lost.
   - Cards you did not play stay in your hand. You can save them for a later turn.
   - Anti-fans (黑粉) cannot be kept. Put any anti-fans in your hand in your discard pile.
   - Draw 5 new cards. If your deck runs out, shuffle your discard pile to make a new deck.
   - **Hand limit.** If you now hold more than 7 cards, choose cards to discard until you hold 7.

### Variant under test. Refill to 5 (补到 5 张)

Choose one way to draw before the game starts. The steps above are the main rule (每回合抽 5 张). This variant changes the clean-up step.

- Cards you did not play stay in your hand. **Anti-fans stay too.**
- Draw until you hold 5 cards. Always draw at least 1 card, even if you already hold 5 or more.
- There is no hand limit.
- During your turn, you may spend 1 person to handle an anti-fan in your hand. Put it in your discard pile. Charity still removes anti-fans from the game.

In this variant every card you hold takes the place of a new card. Anti-fans clog your hand until you spend people on them, so attacking costs more.

Heat changes take effect at once. Check status changes as soon as heat crosses 10 or drops below 0 (see `04-heat-and-tiers.md`).

## Phase 4. Settle schedules

1. Each idol who followed their schedule gains the heat shown on the card.
2. **Schedule contest.** Look at schedules of the same type. If two or more idols followed the same type, the one with the most people on the card gains 2 more heat. If there is a tie for most, nobody gets the bonus.
3. Idols who did not follow their schedule gain nothing.
4. Discard all schedule cards and the public event. Return people tokens to the supply.
5. Check for the end of the game (see `05-game-end.md`). If the game goes on, move the round counter forward and pass the first player marker to the left.
