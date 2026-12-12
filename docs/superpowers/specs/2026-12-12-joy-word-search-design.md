# Joy Word Search — design (short)

**Why:** the operator keeps a growing bank of single sentences and needs to pull up, fast, every sentence containing a given run of letters, shown both with the letters in bold and with them blanked out, ready to copy.

**Goals**
- Setup tab: type a sentence and save it; edit/delete; import from CSV (first column, one sentence per row, duplicates skipped); export all to CSV. Import and export are important: they are how the list moves between devices and gets backed up.
- Search tab: type letters → live results in two columns. Left: sentence with the match in **bold**. Right: sentence with each matched letter replaced by `_` (one underscore per letter). Copy button on each sentence, "Copy whole list" on each column.
- Installable from the site (PWA), works offline once installed.

**Rules (agreed defaults)**
- Search is case-insensitive; every occurrence in a sentence is marked.
- Sentences are stored in the browser (localStorage); nothing leaves the device.
- Name "Joy Word Search" may change — keep it in one place (title, manifest).

**Non-goals:** accounts, server, shared online storage.

**Approaches:** (1) single static page, plain HTML/JS, localStorage + CSV import/export — *picked*: free GitHub Pages hosting, no build, works offline; (2) static page + cloud database for shared storage — rejected, adds accounts/cost the user didn't ask for; (3) framework app with build step — unnecessary for two tabs.

**Hosting:** own GitHub repo `JPratchett/joy-word-search`, served by GitHub Pages.
