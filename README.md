# G's Arcade

The arcade website for Greyson's games: a fox-coin brand, coins and a G's Pass to play, and a tee shop.

- `public/index.html` is the home page: the games list, passes, tees, about, and the sign-in and account boxes.
- `public/games/<name>/` holds each game that lives inside the arcade (Six Elements, Zombie Snipe, Chalk Guy Cat Dash, Bedtime Chalk Guy).
- **Jumpy Jumpy On Tour**, the main game, stays in its own repo (GreysonGame2) and Worker (greysonetestgame) so its worldwide score board keeps working. The arcade opens it inside the page and charges a coin.
- `worker/index.js` is the back end (accounts, coins, passes, Stripe), described below.
- `wrangler.jsonc` deploys all this as the Worker `garcade`.

## Accounts, coins and the G's Pass

`worker/index.js` runs the arcade's back end:

- **Grown-up accounts**: email and password (scrambled with PBKDF2, never stored as typed). Sign-in lasts 30 days. Ten wrong passwords lock that email for 15 minutes.
- **Plays**: everyone gets 3 free plays a day (guests too, counted in a signed cookie). After that a play costs one coin, and a G's Pass is unlimited. Paid games' files are locked unless the player has a 6-hour play ticket or a pass, so they can't be opened for free by typing the address.
- **Payments** go through Stripe Checkout: a 20-coin bag (£1.99), and the G's Pass at £3.99 a month or £29 a year. Stripe tells the arcade about each payment through a webhook, and the arcade adds the coins or switches the pass on.
- **Manage billing** opens Stripe's customer portal, where grown-ups can cancel or change a pass.
- All of it is stored in one SQLite Durable Object (`Accounts`). Nothing else needs creating in Cloudflare.

### Switching payments on

Until both Stripe secrets are set, sign-in and free plays work and the buy buttons say payments are coming soon.

1. In Stripe, go to **Developers → API keys** and copy the **secret key**. Start with the test-mode key (`sk_test_...`).
2. In Cloudflare, open **Workers → garcade → Settings → Variables and secrets** and add a **Secret** called `STRIPE_SECRET_KEY` with that key.
3. In Stripe, go to **Developers → Webhooks → Add endpoint**:
   - URL: `https://garcade.openletters.workers.dev/api/stripe-webhook`
   - Events: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`
4. Copy that endpoint's **signing secret** (`whsec_...`) and add it in Cloudflare as a Secret called `STRIPE_WEBHOOK_SECRET`.
5. In Stripe, go to **Settings → Billing → Customer portal** and save it once, so Manage billing works.
6. Test with Stripe's test card `4242 4242 4242 4242`, any future date and any CVC. When it all works, repeat steps 1 to 4 with the live keys.

### Still in preview

The tee shop bag. Tees need a print-on-demand service such as Teemill or Printful.

Jumpy Jumpy lives on its own Worker, so the arcade charges a coin when it's opened from here, but its own address (greysonetestgame) is still free to open directly.

## Adding a game

1. Put its files in `public/games/<game-name>/` (or, if it has its own Worker, just use its address).
2. Add it to the `GAMES` list near the bottom of `public/index.html`.
3. Push to `main` and Cloudflare deploys it.
