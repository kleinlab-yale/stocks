# TickerQuest

TickerQuest combines a free portfolio/watchlist scorecard with a private ten-player family investing game. The public dashboard remains on GitHub Pages and refreshes market data on a weekday schedule. The family game adds shared invitations, simulated stock and crypto trading, realistic tax accounting, and an after-tax leaderboard without requiring anyone to create an account.

## Family Portfolio League

Open `game.html` from the dashboard and choose an equal starting bankroll for all ten seats. A game can run for a week, month, year, indefinitely, or until the first portfolio reaches a host-selected monetary target. The host receives ten unique private invitation links. Older active eight-seat games can be expanded in place from the creator-only Host panel; the two added seats receive the original starting cash and no existing player or portfolio is changed.

The game creator occupies Seat 1. Seat 1's private player credential is sufficient to reveal and authenticate Host controls, while Seats 2–10 remain player-only. Complete recovery links containing both the original host credential and Seat 1 credential continue to work. The creator can:

- invite up to ten players without email addresses or passwords;
- play from Seat 1 while retaining separate creator-only host controls;
- copy a complete private host recovery link that opens Host controls in another browser;
- see every player name beside the private link stored on the host device;
- resend, recover, or replace a player link without changing that live seat's cash, holdings, trades, tax, dividends, or rank;
- invite a new player into any open seat after the game has started;
- reissue an unclaimed invitation or clear a lobby seat;
- start after at least two players have joined; and
- end the game early only after typing `END GAME` and accepting a separate final confirmation, then lock the final standings.

Players can enter any valid U.S.-listed stock or ETF ticker or a supported Coinbase USD crypto pair, check its newest available price, and buy or sell fractional units whenever the game is active, including nights and weekends. Bitcoin accepts `BTC`, `BTC-USD`, or `Bitcoin`; other common crypto symbols such as `ETH`, `SOL`, `XRP`, `DOGE`, and `ADA` are accepted directly and stored as explicit USD pairs. Stocks use the newest shared regular-market, pre-market, after-hours, or closing quote; crypto uses the public Coinbase Exchange 24/7 ticker. Prices, their source, and timestamps appear before execution, and a quote more than seven days old cannot execute a trade. The original dashboard watchlist is only a suggestion list and does not limit game purchases. Everyone can see the leaderboard, each player’s current holdings, and recent league activity. The page is designed for phone use and refreshes the shared game every minute.

Player trends and growth rankings can be viewed for the day, week, month, or full game. Completed New York-time periods award spendable game-cash bonuses to a unique winner: $100 daily, $1,000 weekly, and $10,000 monthly. Tied periods pay no bonus. A permanent Bonus bank shows every player’s lifetime bonus total, even after that cash is invested, with an expandable history of every award.

Named family players have lightweight generated character portraits in the identity banner, host seat controls, trend selectors, and leaderboard. The current player's portrait is prominent at the top of the game, and tapping any leaderboard row opens a larger character card with that player's current positions. The set includes Grandpa “The Wise,” Grandma “The Queen,” Cher “Golden State,” Henry “Merica First,” May “$,” AI DARYL, Chris “The Coder,” Emma “The Baddy,” and Kayla “The Cutie.” Matching tolerates these titles in a player name. Unknown names receive an initial-based fallback avatar.

Shared TickerQuest links use a 1200×630 social preview featuring the six family characters, the live game's dark-green visual identity, and bankroll-neutral game copy so the card stays accurate for leagues with any starting amount.

Cash dividends are credited automatically on the payment date using the shares held before the ex-dividend date. The game records each payment in a permanent dividend ledger and reserves 24% as game tax. Only dividends whose ex-dividend date is on or after feature activation are eligible, so enabling it for a live league never manufactures payments from older events.

### Game taxation

The family league uses a consistent simulated tax model:

- every sale realizes a gain or loss whether or not the proceeds are reinvested;
- purchase lots are sold first-in, first-out;
- net realized losses offset net realized gains;
- a sale below its FIFO cost basis adds no tax and can reduce tax reserved from earlier gains;
- 24% of positive net realized gains is locked as a tax reserve;
- 24% of dividend income is also locked as game tax;
- reserved tax cannot be spent and is subtracted from leaderboard value; and
- a loss followed by a same-ticker repurchase within 30 days is deferred into the replacement lot’s cost basis.

Rank is determined by:

```text
after-tax value = cash + current holdings value − tax reserve
```

These are transparent game rules, not individualized tax calculations or tax advice.

### Shared-service architecture

GitHub Pages serves the public game interface. A small Cloudflare-compatible service stores games, seats, trades, FIFO lots, and wash-sale adjustments in D1. Raw host and player tokens are only returned in private links; the database stores their SHA-256 hashes. The host’s original ten invitation links are also kept in that host browser so they can be copied again without an account.

The service source lives in the same repository:

- `app/api/game/route.ts` — game API, authentication, market checks, and trades;
- `db/schema.ts` and `drizzle/` — durable shared database schema;
- `lib/game-rules.js` — testable money, FIFO, tax, and wash-sale calculations; and
- `site/game.html`, `site/game.css`, and `site/game.js` — family-facing interface.

Because this first version deliberately avoids accounts, a lost player link must be recovered or replaced from a browser authorized as Seat 1 or by the complete creator recovery link. Replacing a player link invalidates the old credential but preserves the complete live portfolio. Player URLs retain only that player's credential. A Seat 1 player link reveals the creator-only Host button; every other seat remains player-only. Complete creator recovery URLs containing both the original host credential and Seat 1 credential also remain valid. Rotating Seat 1 access invalidates every older creator recovery URL without changing the creator's portfolio. These private URLs must be treated like passwords.

## Change the tracked tickers

Edit [`config/watchlist.json`](config/watchlist.json). Each item needs a market symbol and can include a display name:

The included lineup is NVDA, META, AMD, MSFT, GOOG, TSM, and EOSE. The file uses this shape:

```json
[
  { "symbol": "NVDA", "name": "NVIDIA" },
  { "symbol": "META", "name": "Meta Platforms" }
]
```

The next scheduled run will refresh those symbols. Visitors can keep stocks they are considering in a separate browser-local Watchlist without affecting portfolio value, weighting, P&L, or scores. Recording a purchase from a watched ticker moves it into the portfolio automatically.

The trend selector includes daily, weekly, one-year, and five-year views. One-year and five-year lines use weekly historical closes, while the selected horizon also controls the ordering and line color of positions and watched stocks.

Visitors can also add or remove holdings and record any number of purchases for the same ticker, each with its own share count and price paid. The page aggregates the lots into total shares, weighted average cost, cost basis, and unrealized gain or loss. These personal choices stay in that browser. Existing version-one share counts migrate automatically as purchase lots with an unknown price, ready for the user to fill in. A symbol added only in the browser will show as pending until it is also added to `config/watchlist.json`.

## Publish on GitHub Pages

1. Push this repository to `kleinlab-yale/stocks` with `main` as its default branch.
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Run **Actions → Refresh market data & publish → Run workflow** once, or wait for the schedule.

The workflow publishes `site/` to `https://kleinlab-yale.github.io/stocks/`. It refreshes every 15 minutes on weekdays across the U.S. pre-market, regular, and after-hours window, plus a daily 9:11 p.m. New York-time checkpoint. The daily run commits the real market snapshot, which keeps repository activity current so GitHub does not disable the schedule after 60 days without code edits. GitHub schedules can start late during busy periods, so the timestamp and freshness label in the page are authoritative.

If the shared snapshot falls more than one hour behind, the game refreshes held tickers directly through the live quote provider and values positions with the newest available quote. Each symbol keeps its actual quote timestamp, including when a previous quote is carried forward, so a newly generated file cannot disguise an old price as fresh.

The game checks for updates every minute while visible, and immediately after a phone wakes, the browser returns online, or a saved page is restored. A 20-second request deadline prevents one stalled connection from blocking future checks. Failed updates keep the last displayed portfolio and show a persistent warning until a check succeeds; trade requests are never automatically replayed. Stock-price freshness follows scheduled U.S. equity holidays and half-days, so a valid closing price remains usable when the exchange is closed. Crypto still requires a recent 24/7 quote. Held-ticker caches update when the game is opened or refreshed; they are not an unattended portfolio-history service.

## Run locally

```bash
python3 -m http.server 8000 --directory site
```

Then open `http://localhost:8000`.

To refresh the data locally:

```bash
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
.venv/bin/python scripts/fetch_market_data.py
```

## Scoring

Each stock receives a momentum score:

```text
50 + 25 × tanh(day % ÷ 3) + 25 × tanh(week % ÷ 7)
```

The portfolio score is weighted by each holding's current market value. Total return uses only the purchase lots with a recorded price and clearly reports partial cost coverage when some historical prices are still missing. Scores are descriptive game mechanics, not predictions or investment recommendations.

Small information controls beside Market Value, Momentum Score, Cost Basis, Overnight Pulse, and each stock's points reveal these definitions on hover, keyboard activation, or tap without adding permanent explanatory sections to the dashboard.

The Overnight Pulse combines three components:

```text
50% portfolio pre-market/after-hours movement
25% latest Nikkei, Hang Seng, Shanghai, KOSPI, and Taiwan index movement
25% time-decayed headline signal from an 18-hour GDELT news scan
```

The headline scan groups market-relevant coverage into geopolitics, policy, and AI/chips. It can capture reporting about major political or social-media statements, including Trump posts, but does not claim to be a direct or complete archive of any social network.

## Data and limitations

The updater uses the open-source `yfinance` package and public Yahoo Finance endpoints for prices, plus the GDELT DOC 2.0 API for recent news coverage. Neither requires an API key. Quotes and news can be delayed, corrected, unavailable, rate-limited, or incomplete. When a component is missing, the page labels the Overnight Pulse as partial instead of manufacturing a signal. The page always shows its last update time.

## License

MIT. Market data remains subject to the upstream provider's terms.
