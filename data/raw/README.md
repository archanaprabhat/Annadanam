# Raw source data

Put the original Kannur WhatsApp list here as `kannur.txt`.

It was **not** supplied when V0 was built, so this folder is empty. Only the
entries quoted in the build spec were turned into `data/seed/kannur.csv`; the
rest of the ~68 entries still need to be transcribed from the raw text.

After adding `kannur.txt`, turn it into `data/seed/kannur.csv` (one row per
timing rule, column order at the top of that file), mark doubtful rows
`needs_review=true`, and run:

```bash
pnpm seed
```

Do not fabricate entries to reach a count. The importer report lists every row
that needs a human check.
