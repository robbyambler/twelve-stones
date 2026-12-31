# Twelve Stones

A multiplayer Bible trivia board game for phones, in the spirit of classic category-and-token trivia games. It is a static site on GitHub Pages with no database, server or login.

## Commands

- `npm install`, then `npx playwright install chromium`: first-time setup, needed only for tests
- `npm run dev`: local server on port 8080 that rebuilds on every refresh and prints a same-Wi-Fi address for phones
- `npm run check`: check the format of the question bank
- `npm run build`: check questions, then write `dist/index.html`
- `npm test`: build, then play a full game in a browser with three phones and one guest. Screenshots go to `tests/screenshots/`. Look at them after any visual change.

## Layout

- `src/questions.txt`: 240 questions, 40 in each of six categories
- `src/app.js`: everything else, in order: settings, helpers, stones (SVG), HOST (rules), CONNECTIONS, SCREENS
- `src/style.css`, `src/index.html` (page template), `src/qr.js` (QR encoder), `src/fonts/`
- `scripts/build.mjs`: combines `src/` into one file. `dist/` is generated and not committed. Never edit it.

## How it works

- The host's browser holds the only copy of the rules and game state (`S`, plus the secrets in `X`). Every phone, the host's included, draws from the view (`V`) that `push()` sends out.
- Players send actions with `act()`. Only `handle()` changes the game. Check there that the sender is allowed to act, because players' messages can't be trusted.
- The right answer stays in `X` until the reveal. Never put it in `S.q` earlier.
- Phones connect directly over WebRTC with PeerJS 1.5.4, loaded from a CDN. The free PeerJS cloud introduces them, using the room ID `twelve-stones-v1-CODE`. If a change to messages would break older open pages, raise that version.
- Host state is saved in localStorage so a reload resumes the game. A dropped player gets their seat back by ID plus a secret key (both in sessionStorage), or by name if that seat is offline. Keys and removed players live in `K`, never in `S`.
- "Guests" are players sharing the host's phone.

## Rules of the game

- Roll, choose a direction on a 24-space loop, answer for the space you land on. Right: set that stone. Right on a category you've filled: roll again.
- Everyone answers at once. If the player whose turn it is misses, the fastest correct answer who still needs that stone takes it.
- 6 stones wins (one per category) or 12 (two each), after a final question in a category another player picks.

## Constraints

- Keep it static, with no database. No analytics, accounts or trackers.
- No runtime npm dependencies without asking.
- Always pass names and question text through `esc()` before putting them in HTML.
- Don't borrow any existing game's name, board, pieces, characters or art. Keep everything original.

## Design

- Party-game stage: bold, playful, chunky. Built for a phone held in one hand, from 320px wide.
- Deep blue `#22318c` stage with slow light rays (home, board, game over); cool linen `#eef1f7` for forms and the lobby. Bitter for headings and questions, DM Sans for everything else.
- Sticker look: thick ink outlines (`--edge`) and hard drop shadows (`--lift`) on buttons, tiles, cards and answers. Buttons press down when tapped.
- The stones are the hero. Each category has its own color and its own cut, so color is never the only cue.
- Motion should tell players what's happening: the board deals in, pawns hop space by space, the die tumbles, the turn banner pops, answers rise in, reveals get a stamp, and correct answers and wins get confetti. Classes starting `fx-` play once; `draw$()` ignores them when deciding whether to re-render. JavaScript effects check `calm`. Reduced motion turns everything off.
- Plain, sentence-case copy; a little playfulness in stamps and banners ("Correct!", "Stolen!"). Buttons say what they do.

## Questions and Scripture

Format: `Question|Correct answer|Wrong|Wrong|Wrong|Reference`. The app shuffles answers, curls quotes, and links the reference to esv.org.

- Every question needs one specific reference: a verse or a range. Quotes, names and terms follow the ESV (Ahasuerus, Cherith, breastpiece).
- Only one answer may be right. Avoid questions that depend on disputed interpretation.
- Crossway's permissions page (https://www.crossway.org/permissions/) says AI systems may not access or process the ESV text. Don't fetch, paste in or bulk-check ESV text. When wording needs checking, list the questions for Robby to check himself.
- Say plainly which questions you haven't verified.
- Keep the ESV copyright notice in the How to play dialog and README.

## Known gaps

- [x] Real phones: Robby played with a second phone on 2026-12-31 and it worked. The automated test still uses a stand-in for PeerJS (`tests/peer-shim.js`).
- [ ] Robby to check ESV quotes. Only Genesis 28:12, Hosea 1:9, Matthew 2:11 and James 2:26 were confirmed. A 2026-12-31 review (from memory, no ESV text) found quoted wording on questions.txt lines 30, 84, 92, 93, 112, 138, 150, 164, 195, 240, 243, and near-ESV phrasing on 23, 60, 159, 175, 182, 232, 241, 242.
- [ ] Compare the copyright notice with Crossway's exact "ESV Digital Permissions" wording.
- [ ] The free PeerJS cloud and its relay servers come with no uptime promise. If connections fail often, look at a dedicated TURN relay.

## Ideas, not started

Ask before building any of these: bundle PeerJS instead of using a CDN; difficulty levels; question packs (missions, church history); teams; a TV or projector view; a home-screen icon and offline play.

## Deploying

Pushing to `main` tests, builds and publishes `dist/` through `.github/workflows/deploy.yml` to https://robbyambler.github.io/twelve-stones/. Pages source is GitHub Actions. The game is also linked from the robbyambler.github.io site (section `#stones`).
