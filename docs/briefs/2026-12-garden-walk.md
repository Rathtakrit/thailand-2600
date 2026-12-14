# Brief: About page garden walk

Asked for by the owner on 2026-12-12. Replaces the 3D pavilion from `2026-12-overhaul.md`.

## Idea
The top of About is a drawn Thai garden. A stone path leads to a sala. The six scoring criteria lie on the path as
projected light. Lighting them walks you to the sala, then "Want to know more about us?" leads down to the About text.

## Decisions (2026-12-12)
| Topic | Decision | Why |
|---|---|---|
| Layout and style | Layout from the owner's garden drawing, style from Thai mural art (gold lines, curly clouds, pastel) | Owner's reference pictures |
| Pavilion | A flat drawn Thai sala, no text on it; the 3D CSS pavilion is removed | Owner's pick, so it matches the drawing |
| Flowers | Thai jasmine, lotus, golden shower (ratchaphruek), orchid, frangipani | Owner named jasmine and lotus; Claude picked the other three |
| Path words | The six criteria, lit like a projector: white by day, warm white at night | Owner's words |
| Walking | Pointer over a word, or scrolling, lights it and moves closer to the sala. Phones walk by scrolling | Owner's pick |
| Explanations | Tapping a word shows what the judge looks for; the six buttons under the pavilion are gone | Owner's pick |
| End button | "Want to know more about us?" / "อยากรู้จักเรามากขึ้นไหม": flowers shine, page glides to the About header | Owner's words |
| Night | Sky lanterns float around the sala, with moon and stars | Owner's words |

Small technical picks (Claude's): drawn in SVG, no image files or packages; no motion for visitors who ask for reduced
motion.

## Changes (2026-12-13)
The owner asked for a garden the size of one screen, drawn like the home page room, with a far-away sala.

| Topic | Decision | Why |
|---|---|---|
| Size | One screen tall (window minus header and phone tab bar). The picture keeps its shape and is trimmed at the edges, never stretched | Owner: "drawn in the screen size" |
| Style | Flat colours, no outlines, like the home page room. The About page's pink, mint and gold stay. Replaces the Thai mural style above | Owner: "same style as the other page" |
| Sala | Small on the horizon at the end of a path that narrows toward it | Owner: seen from far away |
| Path words | Lie flat on the stones like light shone onto the path: a faint shadow until reached, then a warm fairy-light glow. Near words are bigger, far words smaller; the nearest is medium sized | Owner's words |
| Walking | Moving the pointer over the next word walks one step: the view glides toward the sala and the following word grows. In order, 1 to 6. Scrolling no longer walks. Tab does the same for keyboard users | Owner's pick; order and Tab are Claude's |
| Arrival | After word 6 the sala is close and large, and "Want to know more about us?" drops down | Owner's words |
| Phone | A close-up of the sala with the six words under it in two rows of three, all lit; tap a word for its explanation; the button shows from the start. Also used on tall screens (portrait tablets) | Owner's pick; tall screens are Claude's |
| Arch | The flower arch is removed: the walk would pass through it | Claude's pick, accepted by the owner |
| Hint | "Move your pointer along the glowing words to walk to the sala." On touch screens: "Tap a word to see what the judge looks for." Thai uses the site's word for the judge, ผู้ให้คะแนน | Wording agreed in the plan |

Small technical picks (Claude's): still drawn in SVG with no image files or packages; the camera is a CSS transform; a word lights only on a real pointer movement, so the path sliding under a resting pointer doesn't walk on its own.

## Changes (2026-12-13, later)
The owner shared a picture of an old yellow Thai shophouse-style building and asked for a pink town hall like it, more Thai flowers, tidier phone words, and a way back after reaching the building.

| Topic | Decision | Why |
|---|---|---|
| Building | The sala becomes a two-storey pink town hall in the old Thai shophouse style: a gabled porch with a round emblem, a balcony with a white railing, arched windows with open shutters, a tiled hip roof. Only the building style is taken from the picture, not the drawing, its people, shops or logo | Owner: "like the first picture … like town hall", "I like the pavilion in pink" |
| 3D look | Drawn seen from a front corner: the front and the right side both show, with the side in shade. Still flat colours | Owner's pick (over a real 3D model) |
| Colours | Pink walls, cream trim, dark green shutters and roof tiles, small gold details. At night the windows glow | Owner's pick |
| Flowers | Added marigold borders along the path, bougainvillea on the building and in two pots, hibiscus and ixora bushes, butterfly pea on a bamboo fence, globe amaranth in the grass. Jasmine, orchid, frangipani, golden shower and lotus stay | Owner: "more fill with Thai famous flower in 2D"; which flowers are Claude's |
| Walk back | Once the town hall is reached, a small "Walk back to the start" button (Thai: เดินกลับไปจุดเริ่มต้น) sits under "Want to know more about us?". It glides back to the far view and dims the words. Hidden on phones and for reduced motion, where there is no walk | Owner's pick; fixes "cannot go back to the first look" |
| Phone | The six words in one column down the path, in order 1 to 6, a little bigger lower down. The town hall is drawn a little smaller so it fits | Owner's pick |
| Hint | "walk to the sala" becomes "walk to the town hall"; Thai ศาลา becomes ศาลากลาง | Follows from the new building |

Small technical picks (Claude's): the town hall is drawn in code with a vanishing point off to the right; the camera stops a little further back at the end so the buttons don't cover the roof; unused pavilion colours were removed.

## Changes (2026-12-13, plants and objects)
The owner shared reference pictures of soft, round, cute plants and garden objects and asked for the garden to be redrawn in the home page's style.

| Topic | Decision | Why |
|---|---|---|
| Style | Flat colours, no outlines, like the home page room, with the round, bumpy shapes of the references. Only the general look is borrowed; nothing is copied from the reference drawings | Owner's references and "the style I used in the home page" |
| Ground flowers | The small pin-shaped flowers in the grass are gone | Owner |
| Flowers | Still Thai flowers (jasmine, orchid, frangipani, allamanda, ixora, marigold, bougainvillea, golden shower, lotus, butterfly pea), drawn with round petals. Hibiscus (ชบา) was replaced by yellow allamanda (บานบุรี) | Owner's pick; the owner asked for a yellow flower instead of hibiscus on the bushes, allamanda is Claude's pick |
| Bushes | Round mounds with a bumpy edge and a lighter top, small flowers spread over them | Owner: the old bush flowers looked odd |
| Path edges | Small clumps of marigold and jasmine on stems, bigger near you and smaller toward the town hall. Hedges are set back from the stones, and a clump is left out wherever it would touch a hedge or the pond | Owner's pick; the owner asked to fix the overlaps |
| Trees | Fluffy bumpy crowns; each trunk branches up into its crown so nothing floats loose. The big front tree is a rain tree (จามจุรี) with pink flowers | Owner: "make the tree branch connect"; rain tree is Claude's pick |
| Objects | Clay pots with a rim, a rounder bamboo fence, softer lotus. New: a watering can, three mushrooms and a pink-roofed birdhouse on the big tree | Owner's pick |
