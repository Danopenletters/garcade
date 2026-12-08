# Grey Arcade

Live at **https://greyarcade.co.uk**. `www.greyarcade.co.uk` and the old `garcade.openletters.workers.dev` address redirect there (API calls on the old address still work).

The arcade website for Greyson's games: a neon monkey mascot brand, coins and a Grey Pass to play, and a tee shop. Colours come from the monkey: night purple `#120a26`, magenta `#ff2fa8`, cyan `#22e4ff`, violet `#7b3ff2`, lavender `#8d86b8` (see the NEON THEME block at the end of `public/index.html`).

- `public/index.html` is the home page: the games list, passes, tees, about, and the sign-in and account boxes.
- `public/img/` holds the monkey mascot (`mascot.webp`, `mascot-logo.webp`), the game covers and the Jumpy Jumpy characters (rendered from the game's own drawing code).
- `public/games/<name>/` holds each game that lives inside the arcade (Stick Fight, Six Elements, Zombie Snipe, Chalk Guy Cat Dash, Gone Fishing, Bedtime Chalk Guy). Gone Fishing's source lives in the gonefishing repo; copy its `index.html` and `three.module.min.js` here to update it.
- **Stick Fight** (`public/games/stick-fight/`) is Greyson's fighting game, with two modes. **Story** is an Altered Beast-style side-scroller: walk and jump through four stages, beat the glowing orb carriers for power orbs (each makes you stronger, the third turns you into the stage's beast: bear, lizard, lion, shark), then fight a big boss (Thornback, Croc King, Scorpion Queen, Jack). Phones get a joystick plus Attack and Jump buttons. **Arena** is the quick two-tap mode: tap the left or right side to hit whoever is there, with ten levels and endless. `beast.js` and `beastart.js` are Story mode (engine, beasts and bosses), `game.js` the Arena engine and shared drawing, `levels.js` the backgrounds and Arena levels, `screens.js` the menus, shop and saving. Coins and skins are saved in the player's browser and can't be bought with money.
- **Jumpy Jumpy On Tour**, the main game, stays in its own repo (GreysonGame2) and Worker (greysonetestgame) so its worldwide score board keeps working. The arcade opens it inside the page and charges a coin.
- `worker/index.js` is the back end (accounts, coins, passes, Stripe), described below.
- `wrangler.jsonc` deploys all this as the Worker `garcade`.

## Accounts, coins and the Grey Pass

`worker/index.js` runs the arcade's back end:

- **Grown-up accounts**: email and password (scrambled with PBKDF2, never stored as typed). Sign-in lasts 30 days. Ten wrong passwords lock that email for 15 minutes.
- **Plays**: everyone gets 3 free plays a day (guests too, counted in a signed cookie). After that a play costs one coin, and a Grey Pass is unlimited. Paid games' files are locked unless the player has a 6-hour play ticket or a pass, so they can't be opened for free by typing the address.
- **Payments** go through Stripe Checkout: a 20-coin bag (£1.99), and the Grey Pass at £3.99 a month or £29 a year. Stripe tells the arcade about each payment through a webhook, and the arcade adds the coins or switches the pass on.
- **Manage billing** opens Stripe's customer portal, where grown-ups can cancel or change a pass.
- All of it is stored in one SQLite Durable Object (`Accounts`). Nothing else needs creating in Cloudflare.

### Switching payments on

Until both Stripe secrets are set, sign-in and free plays work, and the buy buttons and basket checkout say payments are coming soon.

1. In Stripe, go to **Developers → API keys** and copy the **secret key**. Start with the test-mode key (`sk_test_...`).
2. In Cloudflare, open **Workers → garcade → Settings → Variables and secrets** and add a **Secret** called `STRIPE_SECRET_KEY` with that key.
3. In Stripe, go to **Developers → Webhooks → Add endpoint**:
   - URL: `https://greyarcade.co.uk/api/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
4. Copy that endpoint's **signing secret** (`whsec_...`) and add it in Cloudflare as a Secret called `STRIPE_WEBHOOK_SECRET`.
5. In Stripe, go to **Settings → Billing → Customer portal** and save it once, so Manage billing works.
6. Test with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. When it all works, repeat steps 1 to 4 with the live keys.

## Prize Zone

- **Tickets** are a separate currency earned by playing: 1 a minute while a paid game is open (2 with a Grey Pass), up to 60 a day (120 with a pass). The page asks for a ticket once a minute; the server only pays out if the player has a live play ticket for that game and a minute has passed.
- **Egg Grabber**: 10 tickets a grab. Odds: common 55%, rare 27%, epic 14%, legendary 4%. A duplicate gives back 2, 3, 5 or 8 tickets by rarity.
- **Badges**: 100 in `public/badges.json` (20 subjects × Neon, Hot, Cosmic, Shadow, Golden). The art is drawn in `badgeSVG()` in `public/index.html`; open `/?gallery` to see all 100.
- **Nickname and shown badge**: set from the account box and the collection. Nicknames are 2–16 letters, numbers, spaces, `-` or `_`, and are only shown to the player themselves for now.
- Settings live at the top of `worker/index.js` (`TICKET_DAILY_CAP`, `GRAB_COST`, `RARITY_ODDS`, `DUPE_REFUND`).

## Admin panel

`/admin.html` (also linked from the account box for admins) lets admins:

- search every account and see coins, tickets, badges, pass and when they were last seen
- set a role: **Player**, **Tester** (unlimited plays and free Egg Grabber grabs) or **Admin** (the same, plus this panel and the orders page)
- gift or take away tickets and coins, and give or remove a free Grey Pass
- set a new password (signs them out everywhere), sign someone out, clear a nickname, or delete an account
- create accounts directly, for friends who need a login
- switch games on or off under **Games**. A switched-off game disappears from the arcade for players and its files won't open for them, but testers and admins still see it (marked "Switched off · staff only") so they can try it before it's ready. The list of games the panel knows about is `GAME_NAMES` at the top of `worker/index.js`; add new games there too

Emails in the `ADMIN_EMAILS` secret are always admins and can't be demoted or deleted. Every admin action is listed under "Recent admin activity".

## Tee shop

- **Basket**: pick a tee and a size, then open the basket (top right) to change quantities. It's kept in the visitor's browser.
- **Prices** are set in `worker/index.js` (`TEES`, `teePrice`, `SHIPPING`, `FREE_SHIP_FROM`), and the server works out the total, so nobody can change a price in their browser. Kids' tees £16, adult tees £20, UK delivery £3.95, free from £35, and Grey Pass holders get 10% off.
- **Checkout** is Stripe: it collects the UK delivery address and the payment, and emails a receipt. No account is needed.
- **Orders page**: `/orders.html` lists paid orders with the delivery address, what to print and the total, with "Copy address" and "Mark as posted". Only emails listed in the `ADMIN_EMAILS` secret can open it (sign in on the arcade first).

To let yourself see orders, add a **Secret** in Cloudflare called `ADMIN_EMAILS` with your account email (or several, separated by commas), then create an arcade account with that email.

Print-ready artwork lives in `print/` (transparent PNGs at print size), starting with `jumpy-jumpy-tee-print.png` and `mascot-tee-print.png` (the monkey is 1536 × 1024; ask the artist or image tool for a bigger version before printing large).

Orders aren't sent to a printer automatically yet. For now, place each one with your print-on-demand service (Teemill, Printful and so on) by hand from the orders page, then mark it as posted.

Jumpy Jumpy lives on its own Worker, so the arcade charges a coin when it's opened from here, but its own address (greysonetestgame) is still free to open directly.

## Adding a game

1. Put its files in `public/games/<game-name>/` (or, if it has its own Worker, just use its address).
2. Add it to the `GAMES` list near the bottom of `public/index.html`, and to `GAME_NAMES` (plus `PAID_GAMES` or `FREE_GAMES`) in `worker/index.js`.
3. Push to `main` and Cloudflare deploys it.
