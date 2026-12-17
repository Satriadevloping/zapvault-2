# ZapVault v3

A demo bank app for fun. One CAD account, live prices for the top 30 coins plus Monero, and
Zap Coin, a made-up meme coin with a simulated price (about $20 to $35). No real money moves.
Plain HTML, CSS and JavaScript modules. No build step, no frameworks, no API keys.

## Start it on your computer (Linux)

Double-click is not enough (JavaScript modules need a small local server). Run:

```bash
bash ~/Desktop/zapvault-v3/start-zapvault.sh
```

It opens http://localhost:8093 in your browser. Keep that terminal open while you use the app;
press Ctrl+C (or close the terminal) to stop it.

v1 used port 8080 and v2 used 8090. Each version has its own port, so the browser never mixes them up.

## What is new in v3

- English only. Starts empty: $0 and no activity. Set your balance in Settings > Edit balances.
- Vault, savings goals, Add money and the fake contacts are gone.
- New Transfer tab: send or request by phone number (dashes appear while you type) or email (checked).
- Sends, requests and crypto orders show a short loading screen.
- Activity: add your own entries (money in or out, name, amount, icon, date, time, status, card),
  edit or delete any entry.
- Cards: no nicknames; Card settings with freeze, online, contactless, ATM, outside Canada,
  monthly limit, main card, replace card.
- Settings: your name, pop-up messages, crypto auto-refresh, Help and support, Clear activity, Reset app.
- Live crypto prices refresh every 15 seconds (one call to CoinGecko each time).

## Balance rules

- Send: takes the money right away. Request: adds it when you tap Mark as paid.
- Crypto buy or sell: changes both your CAD balance and your coins.
- Entries you add yourself change the balance once, only if "Update my balance" is on.
- Editing or deleting an entry never changes the balance. Use Edit balances for that.

## Put it online and add it to your iPhone

1. Go to https://app.netlify.com/drop and drag the `zapvault-v3` folder onto the page.
2. Open the `https://...netlify.app` address in Safari on your iPhone.
3. Tap Share, then Add to Home Screen, then Add.

## Updating later

The app now loads fresh files from the server first and only uses its saved copy offline,
so changes show up on a normal reload. Your wallet data is never deleted by an update.

## Where to change things

`js/config.js` is the data table: support phone and email, Zap Coin price, loading times,
activity icons, cards, refresh speed.

## Support contact

The support phone (+1 888 555-0147) is a fictional 555 number and does not ring anywhere.
The email zapvaultsupport@proton.me only works if you create that address yourself at proton.me.
