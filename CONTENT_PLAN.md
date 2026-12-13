# Content plan

The map is the product. Content exists to help someone find a meal today, and to
help Google and AI assistants understand which page answers that question.

## Who we write for

- A person in Kannur who needs lunch today and is searching on a phone.
- A family travelling to a temple and checking whether food is served.
- A student or worker who wants a free meal without asking anyone.
- A contributor who knows a temple's real timings and wants to add them.

Write in plain Malayalam first, then a short English version. No marketing tone.
No promises we cannot keep: timings are community-confirmed, so say "call before
you travel".

## Page types and what each one is for

| Page | Search intent | Title pattern (Malayalam) | Title pattern (English) |
| --- | --- | --- | --- |
| Home | "ഇന്ന് അന്നദാനം", "free food Kannur" | അന്നദാനം — കേരളത്തിലെ ക്ഷേത്രങ്ങളിൽ സൗജന്യ ഭക്ഷണം | Annadanam — free food at Kerala temples |
| District | "കണ്ണൂർ അന്നദാനം" | കണ്ണൂരിലെ അന്നദാനം — ഇന്നത്തെ സമയങ്ങൾ | Annadanam in Kannur — today's timings |
| All places | "എല്ലാ അന്നദാന സ്ഥലങ്ങളും" | കണ്ണൂരിലെ എല്ലാ സൗജന്യ ഭക്ഷണ സ്ഥലങ്ങളും | All free-food places in Kannur |
| Spot | temple name + "annadanam" | {ക്ഷേത്രം} അന്നദാനം — സമയം, സ്ഥലം | {Temple} annadanam — timings and location |
| Calendar | "മലയാളം കലണ്ടർ", "ഇന്ന് ഭക്ഷണം" | മലയാളം കലണ്ടർ — ഏത് ദിവസം എവിടെ ഭക്ഷണം | Malayalam calendar — where food is served |
| Submit | contributor intent, not search | വിവരം ചേർക്കുക | Add a place |

Every page gets one canonical URL and `ml` / `en` alternates. The Malayalam page
is the default for search.

## Launch content (Kannur)

1. **68 seed places.** Already in `data/seed/kannur.csv`. Each needs a short
   Malayalam description, an English name, a town, and at least one timing rule.
2. **Exact pins.** Town-centroid pins are placeholders. Replace the highest-traffic
   temples first: Parassinikkadavu Muthappan, Cherukunnu Annapoorneshwari,
   Kunnathoorpadi, Puralimala, Payyanur Subrahmanya, Rajarajeshwara Taliparamba.
3. **Photos.** One real photo per verified place, taken by the owner/contributor,
   with permission. No copied Google Images and no scraping photos from Google
   Maps. A place without a photo keeps the bundled placeholder image.
4. **Phone numbers.** Only public temple-office numbers, checked by calling once.
5. **Festival meals.** Add dated events for Theyyam season, Pooram, and temple
   festivals. These feed the "This week" band and spot pages.

## Ten pages to write after launch

These are real answers, not filler blog posts. Publish one per week.

1. ഇന്ന് കണ്ണൂരിൽ എവിടെ സൗജന്യ ഭക്ഷണം കിട്ടും? (A live guide explaining how to use
   the map and the "Near me" button.)
2. പറശ്ശിനിക്കടവ് മുത്തപ്പൻ ക്ഷേത്രത്തിലെ അന്നദാനം: സമയം, എത്തിച്ചേരാനുള്ള വഴി.
3. കണ്ണൂരിലെ പ്രധാന ക്ഷേത്രങ്ങളിലെ ഉച്ചഭക്ഷണ സമയങ്ങൾ.
4. മലയാളം കലണ്ടർ എങ്ങനെ വായിക്കാം (നക്ഷത്രം, തിഥി, മാസം).
5. കർക്കിടക മാസത്തെ അന്നദാനം: എവിടെ, എപ്പോൾ.
6. മണ്ഡലകാലത്ത് ദർശനവും ഭക്ഷണവും: കണ്ണൂരിലെ പട്ടിക.
7. ഒരു ക്ഷേത്രത്തിലെ അന്നദാന വിവരം എങ്ങനെ ചേർക്കാം (contribution guide).
8. വയനാട് / കാസർകോട് / കോഴിക്കോട്: അടുത്ത ജില്ലകളിലേക്കുള്ള വിപുലീകരണം.
9. യാത്ര ചെയ്യുന്നവർക്ക്: ഭക്ഷണം ലഭിക്കുന്ന സ്ഥലങ്ങൾ തിരഞ്ഞെടുക്കാനുള്ള 5 വഴികൾ.
10. അന്നദാനം എന്നാൽ എന്ത്? ക്ഷേത്രങ്ങളിലെ സൗജന്യ ഭക്ഷണത്തിന്റെ അർത്ഥം.

Each article should link to at least three spot pages and the calendar. Spot
pages should link back to the district page, not to articles.

## Metadata rules

- One `<h1>` per page. It should contain the place name or the exact search phrase.
- Descriptions: 120–155 characters. Malayalam descriptions must be written, not
  machine-translated.
- Do not repeat "ക്ഷേത്രം" in every card or heading. The page context already says it.
- Use the real town name, not "Kerala". "പറശ്ശിനിക്കടവ്" is a stronger signal than
  "കണ്ണൂർ".
- Every spot page gets `Place` JSON-LD with geo coordinates, address, and phone
  when known.

## Accuracy and trust

- A place is `verified` only after a person confirms the timing. `community_list`
  means it came from a list and may be stale.
- When a timing changes, update the rule and the `verified_at` date. Do not delete
  the old value silently.
- Remove a place from the public list (`is_active = false`) when it stops serving,
  or when the temple asks us to. Keep the row for history.
- Never invent a timing to fill a gap. "Timings not confirmed" is better than a
  wrong time.

## Monthly rhythm

1. Check the five most-viewed spot pages and fix stale timings.
2. Add any new festival meals for the coming month.
3. Ask the WhatsApp group for corrections.
4. Publish one article from the list above.
5. Re-run `pnpm typecheck`, `pnpm test`, `pnpm build`.

## What not to do

- Do not add other faiths or generic restaurants. The product is temple/kavu/
  ambalam annadanam.
- Do not scrape Google Maps reviews or photos.
- Do not promise "free food every day" unless the rule really says daily.
- Do not create thin pages for every village with no places. A district page with
  zero entries is worse than no page.
