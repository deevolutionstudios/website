# deevolutionstudios.com: notes for Claude

## Done from the studio assistant (outside this repo's sessions)

Richard also works with a studio assistant session that handles stores, accounts and the studio's tools. It records what it
did here so this repo's sessions don't ask him to do it again. **Before asking Richard to do something, check this list
and the "DES Studio Tracker" Google Doc (the studio's to-do list): it may already be done.** When you finish something
studio-wide yourself, tick it off in that doc too.

Studio-wide (Nov 3, 2026):
- **Studio Control Room** is live: a private Cloudflare Worker that checks every game hourly (GitHub builds, Render,
  App Store, Google Play, RevenueCat, AdMob) and writes its numbers to the Google Sheet "Control Room data". The 9:00
  morning briefing reads that sheet. Its code is in the private repo deevolutionstudios/control-room; every push to main
  deploys it (GitHub Actions), so nobody runs wrangler by hand.
- **Render is on the free Hobby plan** (moved from Pro, $25/month): at most 2 custom domains (both in use; a third
  costs $0.25/month), 25 services, 500 build minutes and 5 GB bandwidth a month. Every site is on a free instance.
- **GitHub is on the Free plan**: 0.5 GB of Actions storage. Build files (artifacts) are kept 1 day in Candi, D2048,
  Mergy and Elementra; Candi, D2048 and Mergy have a "Clean up old builds" button (keeps the newest 2). Keep any new
  workflow's `retention-days` at 1.
- **Google Play**: the service account play-publisher@candis-swamp-hop.iam.gserviceaccount.com has account-level
  "View app information" and "Release apps to testing tracks" for every app (never production).
- **RevenueCat**: one project per game. Candi's is named "Candi's Swamp Hop" (d23649fd; renamed from "De-Evolution
  Studios"), D2048 6f1e1431, Elementra aeaa6d5f.
- **AdMob**: sellers.json is Transparent with deevolutionstudios.com verified (the domain was verified in Google Search
  Console with a DNS TXT record at Hostinger: keep that record).
- **Email**: Apple's "has completed processing" and TestFlight "is now available to test" emails skip the studio inbox
  (Gmail filter, label "Cleaned up"). App Review results still arrive.
- **Google Play managed publishing is always OFF; Apple always automatic release** (Richard, Nov 23, 2026: "we always push live
  when they approve. Never do this again."). Every Play app publishes by itself the moment Google approves it; never turn
  managed publishing on (Mergy 65 sat approved for five days waiting for a Publish click). Turned off for every app Nov 23.

This repo:
- **"More from us" list** (Nov 4): `promo/games.json`, written by tools/build.js from tools/games.js (`PROMO` picks the
  games and their order: Mergy, D2048, Candi; store links follow each game's `live` flags). Every game's "More from us"
  card reads it (Mergy's Settings first), so keep its fields as they are (id, name, tagline, icon, page, ios, android).
  .htaccess lets any app read /promo/ (CORS) and caches it an hour.
- **Mailing list: MailerLite** (Nov 5, studio account deevolutionstudios@gmail.com, account 2770936). Every page's footer has
  "New game alerts" (form "Website release news sign-up", id 203289542855231042, group Release news); the tester page posts
  straight to form "Website tester sign-up" (203289329782490467, group Testers, fields game and device; no Formspree since
  Nov 5, the contact form still uses Formspree). Both use MailerLite's confirm email. Email designs: _src/email/ (template.html is the studio
  template; images in assets/email/, PNG/JPG only). Privacy notice has #news and #testers sections for these.
- deevolutionstudios.com is verified in Google Search Console (DNS TXT record at Hostinger, Nov 3).
- **Dumpling Weather** (Dec 18, from the Skyline project's session, Richard's call: "how my other apps do it"): the studio's weather
  app has its page `/dumpling/`, policy `/dumpling/privacy/` (synced from Skyline `public/privacy.html`) and `/support/#dumpling`;
  pictures in assets/img/dumpling/ (from Skyline's design/store). No accounts, so no delete page: build.js now links a
  delete page only for games with `deletion`. It is `comingSoon` with `appStore.live: false` and **not in `PROMO` yet**:
  on approval day set `live: true` and add `'dumpling'` to `PROMO`, so every game's More from us shows it. It has no
  playable or video ad yet. Dumpling itself shows the More from us card in Settings and never shows ads.
  That day's sync also wanted to change the Candi, Elementra-terms and Mergy policy copies from the game repos on this
  PC; they were left as they were (not reviewed).
- **iPhone Duo** (Dec 21, Richard): games updated for the Duo (D2048 2.2, Elementra 1.0.2, Mergy 1.1, Dumpling 1.0) have a
  `duo: { text, shots }` entry in tools/games.js, shown as "Made for iPhone Duo" under the screenshots (projectPage in
  build.js; pictures `assets/img/<game>/duo-*.webp` and `-full.webp`, from each game's Duo store art on Richard's PC), and
  "iPhone Duo" in their Platforms line. The home page, About and Services say we build for phones, tablets and foldables.
  A new Duo game: add its `duo` entry and pictures the same way.
- **House ads: our own playable ads** (Nov 5, Richard's call: shown in our games when they ask for an ad). Sources in
  `_src/playables/<game>/` (index.html + assets/, art made by prep-assets.py from the game repos); `node
  tools/build-playables.js` inlines everything into one file per game in `playables/<game>/` (index.html for our games,
  plus `-mraid.html` and `-google.zip` for ad networks) and copies `house-ads.js` (the serving code each game keeps a copy
  of) and `test.html` (plays a game asking for ads). Then `node tools/build.js` writes `promo/ads.json` (the list and the
  rules: share 20%, fill when AdMob has nothing, 2 a day per game, 14 days off after a tap) from games.js. Candi, D2048,
  Mergy and Elementra (Nov 5); D2048, Candi and Glimmlings show them (web now, apps from their next builds). Richard's
  rule (Nov 5): Mergy and Elementra are advertised but never show ads themselves (only their "More from us" card);
  Colorwise has no ads. Copies of house-ads.js live in D2048, Candi, Glimmlings and the game starter
  (deevolutionstudios/game-starter, so every new game has it): after changing it here, copy it to each. .htaccess lets any app read /playables/.
  Each playable carries its build code (the source's fingerprint) in a hidden corner tag (`#ver`); the frames-per-second
  readout used while testing was taken out on Nov 5 for D2048's launch build. Candi's speed (Richard's pick, Nov 5): rise 2.75,
  drift 2.94 per 1/60 s; both playables run their rules at a steady 60 steps a second and draw between steps. While an
  ad plays, the game underneath is hidden (house-ads.js `hush`): on an iPhone both together ran at 6 fps.
- **D2048's and Candi's house ads are videos** (Nov 6, Richard's call; Candi's: lost in the swamp, ends on the big splash with her full "oh no"): `playables/d2048/video.html` plays `ad.mp4` (the 30-second
  ad, 720x1280, ~6 MB; poster `ad-poster.jpg`) and speaks the same postMessage protocol (ready, start, complete at the
  end, cta on a tap during the end card). tools/build.js lists `video.html` in ads.json when a game has one, else its
  `index.html` playable (D2048's playable and its MRAID and Google files are still there for ad networks).
- **Elementra's house ad is a video too** (Nov 14, Richard's call: "like D2048"; version 2 the same day, Richard: "pop and wow"): `playables/elementra/video.html` plays `ad.mp4` (30 s, cut to the battle music's beat: cards slam, rider and dragon art, DRAW 2 / PEEK! / BATTLE! / VICTORY! stamps, a card evolving to Master, online, highlights, end card from 26.5 s). How it was made: `_src/playables/elementra/video/v2/`. Elementra is marked live on both stores in tools/games.js (store badges, house ads in Candi and D2048) and is first in More from us (`PROMO`).
- **Launch emails** (Nov 14): `_src/email/2026-11-elementra-launch.html` (each subscriber's own Met the Developer code from the MailerLite field `elementra_code`); a copy in `promo/email/` so MailerLite's editor could load it. Sent to all 69 subscribers on Nov 14 (Richard's OK).
- **Your Craft Sync downloads** (Nov 7): Richard's WoW companion app (private repo deevolutionstudios/wow-companion)
  keeps its Windows program and addon zip here, on the release `yourcraft-sync`, so its 87 MB download doesn't use
  Render's bandwidth. `_src/yourcraft-sync/` holds the bundle that repo's `npm run release:sync` puts here; the
  workflow `.github/workflows/yourcraft-sync.yml` builds YourCraftSync.exe from it and uploads it. Leave both alone
  unless working on Your Craft.


## Note: shared download allowance (Dec 16, 2026)
- Nothing in this project's code was changed; this is for information only.
- The studio's hosted sites share a monthly download allowance, and December's is used up. Test on localhost, don't load live
  sites over and over in a fresh automated browser, and keep single web files small (well under 40 MB).
