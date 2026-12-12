# Joy Word Search

Store single sentences, then search them by a run of letters. Results show in two lists: the sentence with the letters in **bold**, and the sentence with each matched letter replaced by `_`. Copy one sentence or a whole list.

- **Setup tab:** type sentences, edit or delete them, import from CSV, export to CSV.
- **Search tab:** results update as you type (upper and lower case are treated the same).
- Sentences are saved in the browser on each device. Use Export / Import CSV to back up or move them to another device.
- Install it as an app from the browser (Install button in Chrome/Edge, or Share → Add to Home Screen on iPhone/iPad). Works offline once installed.

## CSV import
- One sentence per line. Commas inside a line are kept.
- A file with several columns is read from the column headed `Sentence`.
- Duplicates (ignoring case) are skipped.

## Updating
Bump `VERSION` in `sw.js` whenever files change, so installed copies pick up the new version.
