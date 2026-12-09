# Overhaul: same idea, fewer words, faster

Picked by Kiwi on 9 December 2026 from a canvas of old and new designs
(https://claude.ai/artifact/9yA3fawg6N8jCv82fCbW8M, private). The idea, colours, fonts, Thai and English, the Home
room, the TV jump and the 3D map stay as they are.

| Area | Picked | Why |
|---|---|---|
| About | Direction A, "Postcard", with a 3D pavilion whose six pillars name the six criteria and turn slowly | About had about 600 words in long paragraphs. Now it has three steps, four short goals, six worries that open on tap and one closing line. |
| 3D pavilion | Built from CSS 3D shapes, not three.js | It loads no 3D library, so About stays light. It stops turning when someone asks the browser for reduced motion. |
| Sign in | Direction A, "Ticket to 2600": a boarding pass that tilts toward the pointer | The 90-word privacy text sat above the buttons. Now one line shows, and "What we keep" opens the full text unchanged. |
| Header | Pill tabs. "Visualized solutions" renamed to "Gallery" (แกลเลอรี) | The shorter name fits both languages. |
| Phone | Slim top bar plus a bottom tab bar: Home, Problems, +, Gallery, About | The old header took 155 px before any content. |
| Problem list | Topic icon cards. Region chips and topic and sort menus apply without an Apply button | Every row used to look alike, and the filters needed an extra tap. |
| Problem page | A side card holds the counts, "I see this too" and "Pitch a solution" | The actions were easy to miss, and half the page was empty. |
| Solutions | The radar stays. The six criteria become tiles, the AI verdict becomes three coloured notes, and the actions share one row | The score is easier to find. The full verdict is still shown. |
| Forms | Topic tiles and region chips on "Name a problem". The pitch form has three labelled parts and Draw, Picture and 3D model tiles | Dropdowns hid the choices. Two paragraphs of help were too much. |
| Home | Light touch: two buttons, the quote kept, a "Top pitches right now" strip, and a shorter "How judging works" | Home now shows real ideas, not only instructions. |
| Speed | The model viewer loads only when a model scrolls near. The drawing pad loads only when opened. Three font weights instead of four (700 stays because the Home headline uses it). Session reads are shared within a request. Problems are counted once | Measured on a production build on our server (audit of `a074e1e`): the model viewer is 333 KB compressed, and the fonts are 8 files totalling 58 KB. |

## Left for later
- Smaller picture variants for gallery cards. These need resizing at upload and a new database column, and previews share the live database.
- A cache for public lists and counts, waiting for measurements on Cloudflare.
- Moving the Home skyline into an image file saves about 52 KB of HTML but only about 6 KB once compressed.

## Follow-up (2026-12-09, after merging PR #18)
- The tab and page are called "Solutions" / "ทางแก้" again; the owner preferred it to "Gallery". The page still lists only pitches with a picture, drawing or 3D model.
- On a solution card the pitch comes first and the judge's radar, scores and notes follow it.
- Sample answers: two per example problem, posted as the "Example" account (`lib/db/seed.ts`). Their verdicts were written by Claude to the judge's rubric, not by the site's AI judge (`model: "sample"` in the data). The same rows were added to the hosted database, which until now had no example problems.
- Three more example problems (Bangkok buses, southern beach erosion, Isan dry fields in Thai) each have one sample answer with a 3D model. The models were built in code with three.js and ship with the site in `public/samples/`; `/files/<id>` redirects those three ids there, so they need no upload storage. They show on the Solutions page.
- The About pavilion can be dragged to turn, and tapping a pillar or one of six buttons turns that pillar to the front and shows what the judge looks for. It still turns on its own when nobody touches it, unless the visitor asks for less motion.
- Loading placeholders now have the shape of the page they stand in for: problem cards, the problem page with its side card, solution cards in pitch-first order, and Solutions page cards.

