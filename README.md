# Twelve Stones

A Bible trivia board game for one to eight phones. It runs in the browser, and the build produces a single file.

## Run it

You need Node 20 or later.

    npm run dev

Open the address it prints. To run the automated test game:

    npm install
    npx playwright install chromium
    npm test

## Publish it

Pushing to `main` tests the game and publishes it to GitHub Pages. In the repository, set **Settings > Pages > Source** to **GitHub Actions** once.

## How it works without a database

The phone that starts the game holds the rules, scores and questions. Other phones connect to it directly over WebRTC, using [PeerJS](https://peerjs.com). The free PeerJS cloud service introduces the phones to each other. No scores or names are stored on a server.

- Keep the host's phone open and awake. If its page reloads, the game picks up where it left off.
- A player who drops out can rejoin with the same name and keep their stones.
- Some office and guest networks block direct connections. If someone can't join, put both phones on the same Wi-Fi or use mobile data.
- With no connection at all, the host can add players who share one phone.

## Privacy

- No accounts, ads, analytics or tracking, and no database.
- The name a player types goes only to the other phones in that game, over WebRTC's encrypted direct connection. Everyone in the game sees it, and anyone with the four-letter code can join, so use first names.
- To introduce the phones, the free PeerJS service (0.peerjs.com), Google's STUN server and, on networks that block direct connections, PeerJS's relay servers see each phone's IP address and the game code. They never see names or answers; relayed traffic stays encrypted.
- Loading the page shares the visitor's IP address with GitHub Pages, and with jsDelivr or unpkg, which serve PeerJS. The PeerJS file is pinned by its hash, so a changed copy won't run.
- Each phone keeps its own name for next time. The host's phone keeps the game, with every player's name, for up to six hours so a reload can resume it. Old games are cleared the next time the page opens. "Forget me on this phone", under How to play, clears it all.

## Rules

- Roll, choose a direction, and answer the question for the category you land on.
- A correct answer sets that category's stone in your breastpiece.
- Everyone else answers at the same time. If the player whose turn it is misses, the fastest correct answer takes the stone.
- When a player's breastpiece is full, their next turn is the final question, in a category another player picks.

## Edit the questions

Questions are in `src/questions.txt`, 40 in each of six categories, one per line:

    Question|Correct answer|Wrong|Wrong|Wrong|Reference

Keep the six `#` headings in order, and run `npm run check` after editing. Answers are shuffled when shown. References open on esv.org, so write them the usual way, such as `1 Samuel 17:40` or `Acts 5:1-10`. Match quotes and names to the ESV.

## Scripture

Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All rights reserved.

## Credits

[PeerJS](https://peerjs.com) connects the phones. The Bitter and DM Sans fonts are used under the SIL Open Font License, included in `src/fonts/`.
