# Scripture Word Study — candidate v0.1 (not production)
 
Based on user-approved v97, commit 0952ab7a2e144e0876a7f190ea92cfc361d37c98. This development branch must not merge or deploy until source ingestion, QA and Kris's approval. No KJV Bible text, data migration, or changes to current WEB. 
 
## Source audit (2026-12-31)
 
| Source | Historical work | Digital source | Distribution status / next action |
|---|---|---|---|
| Noah Webster, An American Dictionary of the English Language | 1828, original text public domain | https://github.com/akaitsurugi/webster1828/ (CSV and unfinished entries); https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Webster1828 | Maintained digital edition CC BY-SA 4.0; separately attribute and distribute any adapted dataset under compatible terms; maintainer reports ~600 incomplete entries. Prefer vetted historical source scans where possible. No assumption that digitization is PD. |
| William Aldis Wright, The Bible Word-Book, 2nd ed. | Macmillan, 1884, original public-domain historical work | https://openlibrary.org/books/OL23281028M/The_Bible_word-book (catalog and historical scan record); https://archive.org/details/biblewordbookglo00wrig | Original edition identified, not modern 2011 Cambridge reprint. Full OCR retrieval and usable entry extraction pending. Human-review OCR and page references; verify handling of embedded KJV passages for UK distribution separately. Do not import the modern commercial transcription or unreviewed OCR. |
| Webster's Revised Unabridged Dictionary | 1913, public domain | https://www.crosswire.org/sword/modules/ModInfo.jsp?modName=Webster1913 (PD module); https://www.gutenberg.org/ebooks/29765 and split volumes 660–670 | CrossWire explicitly labels module PD. Gutenberg edition terms and source notices need preservation. Full export / data integrity validation pending. |
 
Sources identified, not downloaded in this turn. No claim of complete coverage. The six illustrative entries are original concise study paraphrases (four have KJV references but no KJV text); Webster source notes for three entries were checked against public historical dictionary entries. Wright has no imported entry yet. The English term does not identify the Hebrew or Greek lemma on its own. Strong's integration must use edition-specific verified word mappings from licensed KJV source; do not imply WEB is tagged. 
 
## Candidate functionality
* Add a Scripture Word Study resource next to Smith's in Teaching and Journal using existing native resource panel openers.
* Typed exact or prefix lookup, curated inflection aliases, no generated definitions. If there is still selected Scripture text, prefill it on entry; no capture or mutation of notes/marks.
* Distinguish general meaning, historical dictionary summaries and specific verse context; clickable references, separate entry panel to cooperate with existing audience presentation. 
* Small preview scripts are included in the launch shell; offline cache handshake has unique candidate build token. No full dictionary data is in the launch cache.
* User-visible development notice lists six examples and records that full sources are not installed.
* `tools/word-study-import.cjs` normalizes explicit CSV, SWORD IMP export and reviewed page-located JSONL, retaining source IDs and locators. Full source files not yet available. Large corpora will use indexed/sharded resources in the existing resource storage, not cache-all launch.
 
## Tests run
* Eight pure JS checks: case/punctuation, explicit alias, prefix, missing and prototype names, reference rendering, escaped malicious content, WEB word variant.
* Six import parser tests: quoted comma/escaped quote, multiline CSV, IMP markers, markup treatment, Wright OCR rejection, reviewed JSONL.
* Syntax parsed UI adapter and service worker.
* No actual browser, mobile, offline-cache, dictionary source ingestion or audience end-to-end tests yet (computer access unavailable).
 
## Next steps / release gate
1. Download verified sources on development machine, pin versions/hashes, validate originals and licensing (including CC BY-SA if selected). Preserve credits; keep sources distinct. Build complete searchable dataset covering WEB/KJV vocabulary; source coverage report, missing/duplicate entries, reviewed historical senses. Wright original page-located review and UK Scripture-quote scope. 
2. Index by normalized headword and explicit inflections; load alphabet shards lazily via existing offline resource DB, with verified manifest integration and reliable resume. Avoid falsely mapping meanings to a verse without review. 
3. Run both modes, themes, PC dual/single audience, iPhone/iPad/Android phone/tablet, selection and marking/copy interactions, offline preparation/reopen, note save, backup, no-data-loss and source-license regression tests. 
4. Obtain Kris's separate approval for rollout. No translation changes without written Cambridge approval. One Story can link to Word Study when the feature is ready.
