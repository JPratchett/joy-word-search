# Joy Word Search

Store single sentences, then search them by a run of letters. Results show in two lists: the sentence with the letters in **bold**, and the sentence with each matched letter replaced by `_`. Copy one sentence or a whole list.

- **Setup tab:** type sentences, edit or delete them, import from CSV, export to CSV.
- **Search tab:** results update as you type (upper and lower case are treated the same).
- Sentences are saved in the browser on each device. Use Export / Import CSV to back up or move them to another device.
- Install it as an app from the browser (Install button in Chrome/Edge, or Share → Add to Home Screen on iPhone/iPad). Works offline once installed.

## Spelling
When a sentence is added or edited it is checked against a British English dictionary. Unknown words are shown with suggestions; choose **Fix it myself**, **Add anyway**, or **Add words to my dictionary** (remembered on that device, for names and unusual words). CSV imports are not checked.

Credits: [Typo.js](https://github.com/cfinke/Typo.js) (BSD-3-Clause) and the en_GB Hunspell dictionary from [wooorm/dictionaries](https://github.com/wooorm/dictionaries) (licence in `vendor/dictionaries/en_GB/LICENSE`).

## CSV import
- One sentence per line. Commas inside a line are kept.
- A file with several columns is read from the column headed `Sentence`.
- Duplicates (ignoring case) are skipped.

## Updating
Bump `VERSION` in `sw.js` whenever files change, so installed copies pick up the new version.
