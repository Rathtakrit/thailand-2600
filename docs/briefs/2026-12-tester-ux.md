# Before inviting testers

On December 4, Kiwi restored the original TV jump, the contact envelope on About only, and the original solution layout with the full AI assessment visible. The Problems tab and the overview’s Browse problems button still open the separate list. The TV zooms and scrolls to the home-page headline as in the [room intro decision](2026-11-17-about-page-and-room-intro.md).

## What the walkthrough found

| Try it | Before | After |
|---|---|---|
| Open the Problems tab | The tab went to Home. At 1440 × 900 the first problem started 1,756 px down. | The tab goes directly to the list. The first problem started 148 px down on desktop and 325 px down at 390 × 844 in Thai. |
| Pick a province | Selecting Chonburi moved the region list down 342 px. The caption changed the space available to the headline and map. | The map and list have room for changing captions. Switching provinces moved neither. All 77 names fit in both languages at ten widths between 320 and 1440 px. |
| Open Home, then open the list | Home requested about 183 KiB of compressed 3D code while the map was below the screen. The TV waited for the database counts. | Home shows the intro while the counts load. The 3D map loads when it comes into view. Opening the list directly skips the room and map. |
| Sign in from a filtered list | The header dropped the filters. Clicking Sign in again on the sign-in page lost the return destination. | A local test account returned to the same region, topic, and sort order. Old filtered bookmarks still work. |
| Reach an empty list | Clearing the filters on a completely empty list offered the same empty page again. | An empty search offers to clear filters. An empty list offers to name the first problem. |

## Local loading measurements before the December 4 revision

Both production builds ran on this Mac with four example problems and the same scored sample. The first request after each server started delivered the TV link in 282 ms on the original build and 93 ms on the first preview. Repeat visits delivered the link in 8 ms and 13 ms respectively. Repeat figures are medians of seven requests.

For a repeat request to the problem list, the full HTML response went from 277,426 bytes in 14 ms on the old Home page to 29,986 bytes in 8 ms on the Problems page. These times measure HTML delivery on localhost. Hosted database latency, mobile networks, and time to draw the page are separate.

Thai and English browser checks used desktop and simulated phone sizes. The local scored pitch used a saved sample assessment. A fictional reader added a score and a comment. The empty-database wording was checked by rendering the page with zero rows.
