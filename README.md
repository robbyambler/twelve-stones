# Twelve Stones

A Bible trivia board game for one to eight phones. It runs in the browser from a single file, `index.html`.

## Put it on GitHub Pages

1. Create a public repository, for example `twelve-stones`.
2. Choose **Add file > Upload files**, add `index.html` and commit.
3. Open **Settings > Pages**. Under **Branch**, pick `main` and `/ (root)`, then save.
4. After a minute or so the game is live at `https://YOUR-USERNAME.github.io/twelve-stones/`.

## How it works without a database

The phone that starts the game holds the rules, scores and questions. Other phones connect to it directly over WebRTC, using [PeerJS](https://peerjs.com). The free PeerJS cloud service introduces the phones to each other. No scores or names are stored on a server.

- Keep the host's phone open and awake. If its page reloads, the game picks up where it left off.
- A player who drops out can rejoin with the same name and keep their stones.
- Some office and guest networks block direct connections. If someone can't join, put both phones on the same Wi-Fi or use mobile data.
- With no connection at all, the host can add players who share one phone.

## Rules

- Roll, choose a direction, and answer the question for the category you land on.
- A correct answer sets that category's stone in your breastpiece.
- Everyone else answers at the same time. If the player whose turn it is misses, the fastest correct answer takes the stone.
- When a player's breastpiece is full, their next turn is the final question, in a category another player picks.

## Edit the questions

Questions sit near the top of `index.html`, 40 in each of six categories, one per line:

    Question|Correct answer|Wrong|Wrong|Wrong|Reference

Keep the six `#` headings in order. Answers are shuffled when shown. References open on esv.org, so write them the usual way, such as `1 Samuel 17:40` or `Acts 5:1-10`. Match quotes and names to the ESV.

## Scripture

Scripture quotations are from the ESV® Bible (The Holy Bible, English Standard Version®), © 2001 by Crossway, a publishing ministry of Good News Publishers. ESV Text Edition: 2025. The ESV text may not be quoted in any publication made available to the public by a Creative Commons license. The ESV may not be translated in whole or in part into any other language. Used by permission. All rights reserved.
