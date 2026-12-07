# G's Arcade

The arcade website for Greyson's games: a fox-coin brand, coins and a G's Pass to play, and a tee shop.

- `public/index.html` is the home page: the games list, passes, tees and the about section.
- `public/games/<name>/` holds each game that lives inside the arcade (Six Elements, Zombie Snipe, Chalk Guy Cat Dash, Bedtime Chalk Guy).
- **Jumpy Jumpy On Tour**, the main game, stays in its own repo (GreysonGame2) and Worker (greysonetestgame) so its worldwide score board keeps working. The arcade opens it inside the page and charges a coin.
- `wrangler.jsonc` deploys all this as the Worker `garcade`.

## Payments and the shop are in preview

Coins, the G's Pass and the tee bag are pretend for now and live only in each visitor's browser. No money is taken. Real payments need Stripe; tees need a print-on-demand service such as Teemill or Printful.

## Adding a game

1. Put its files in `public/games/<game-name>/` (or, if it has its own Worker, just use its address).
2. Add it to the `GAMES` list near the bottom of `public/index.html`.
3. Push to `main` and Cloudflare deploys it.
