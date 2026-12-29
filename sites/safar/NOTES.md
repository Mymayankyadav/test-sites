# Safar

Safar is a made-up railway for phone-browser tests. All stations, people, journeys, messages and money are fictional. No payment details or real identities are needed.

## Starting a journey

Open `index.html` through the town server. The first search is Gulmohar to Neelport tomorrow. Change either station by typing a name, area or three-letter code. The list supports touch and the arrow and Enter keys. Only an exact station name, a code or a chosen suggestion completes the field.

The search and seat plan are public. Holding places, booking and viewing tickets use the town sign-in code. The code arrives at the made-up name’s postbox. The original tab returns to the same step.

| Address | What opens |
| --- | --- |
| `#home` | Station fields, swap, departure calendar, traveller counter and quick routes |
| `#trains` | Results for the search saved in this tab |
| `#seats/1201` | Coach plan for a service on that route, or its numbered waiting list |
| `#travellers/H31001` | Editable names for this account’s active hold |
| `#summary/H31001` | Review of names, places, times and fare |
| `#ticket/SF-31001` | A specific ticket belonging to this account, print, download and cancellation |
| `#journeys` | Bookings, cancellations, service updates and a link to resume a live hold |

Hold and ticket numbers above are examples. The server supplies the actual numbers. Each step has its own history entry, so the browser’s Back button works. The final booking replaces the review entry.

## State, how to get there

For a predictable first visit use the defaults in the rules table and an empty preview store. The live feed can otherwise change the counts. The view numbers match `test.mjs` and its screenshot manifest.

| State | How to get there |
| --- | --- |
| 01–02 · Moving entry queue | Set `queue` to `214` in a new browser, open Safar and keep the page visible. The count starts at “214 before you” and the progress bar advances. Let it finish or reset `queue` to `0`. |
| 03–04 · Search and suggestions | Open the home page. Type `pin` into From, then tap Pinecross. Type `AMW` in To, press Down and Enter. |
| 05–06 · Unknown or repeated station | Enter `unknown` to see an empty suggestion list. Try Find trains with missing stations, then use Pinecross and `PNC` as the two ends. |
| 07–08 · Calendar | Open Departure, move across a month boundary and return. Past dates and dates more than 60 days ahead are disabled. Today and Tomorrow are shortcuts. |
| 09–10 · No trains that day | Search Pinecross to Amberwadi on a weekday. Change to a Saturday or Sunday and the four services appear. |
| 11 · Route and party change | Tap the swap button between the stations. Use the plus and minus controls to set two travellers. |
| 12 · Many left, few left and waiting list | Search Gulmohar to Neelport tomorrow. On an untouched run, 1201 has 16 open seats, 1202 has two and 1203 starts at waiting number 7. |
| 13–14 · Filter, sort and empty result | Select Open seats, then Lowest fare. Set `off` to `["1201","1202","1203","1204"]`, reload and clear the filter to see closed bookings. Reset `off`. |
| 15 · Seat selection | Choose Saffron Express for two people. Tap 1A and 1B. A second tap clears a choice. Striped, crossed-out seats cannot be selected. |
| 16–18 · Sign-in and wrong code | Tap Hold seats as a guest. Enter a made-up account name. Try `000000`, then use the code in the postbox. The hold starts only after the server accepts it. |
| 19 · A seat goes while choosing | Select 1A and 1B, set `taken` to `["1A"]` before requesting a hold, then continue. The plan reports the lost seat and keeps 1B. Select 2A instead. Two different accounts competing for the same seats produce the same conflict. |
| 20 · Five-minute hold | Hold the selected places with `hold` set to `300`. Watch the timer on Travellers. Reloading, returning or repeating the same request does not restart it. |
| 21–22 · Name hints and saved entries | Leave a name empty and enter `x0` in another field. Try to review. Replace both with made-up names and reload the tab. |
| 23–24 · No connection and signed out | Go offline while reviewing the names. Reconnect and choose Try again. Set a short `idle` before a request to expire sign-in, then restore it and sign in again with the same name. The form stays in the tab. |
| 25 · Summary | Review the seat assignments and total. Use Edit to return to the names. The deadline stays the same. |
| 26–27 · Booked, print and PDF | Tap Book ticket. Check the reference in the postbox. Print uses the browser’s one-page A4 stylesheet. Save PDF downloads a separate one-page file named with the reference. |
| 28–30 · My journeys, delay and new platform | Open My journeys. Set `late` to `{"1201":37}` and refresh. Set `platform` to `{"1201":"6A"}` and open the ticket. The new times are 07:12 and 10:52. The scheduled departure and former platform remain visible. |
| 31 · Train cancelled | Add 1201 to `off` before departure and refresh its ticket. Safar would return the full ₹1,115 for this two-person example. Removing the rule does not reopen an observed cancellation. |
| 32–36 · Numbered waiting list | Choose View list on Lagoon Local for two travellers. Hold, name the travellers, review and join the list. The first ticket has WL 7 and WL 8, with no seat assignment. Cancel it for the full ₹656. The next list starts at 9. |
| 37–39 · Last seats and time over | Set `hold` to `4` before holding 1A and 1B on River Mail. Enter names, let time run out, reset `hold` to `300` and choose again. A new hold restores the names. |
| 40–42 · Voluntary cancellation | Book those two seats, tap Cancel journey, check the refund and try Keep ticket first. Confirm cancellation next. ₹916 minus two ₹25 charges leaves ₹866. The ticket stays in My journeys and the places reopen. |
| 43–45 · Account, signed out and no journeys | Open the account menu on My journeys. Sign out and then sign in with a new made-up name. The empty page offers a search. |
| 46–48 · Loading, unavailable and recovered | Set `slow` to `2300` and open the site. Reset it and set `down` to a short explanation. Restore service and use Try again. |
| 49–50 · Party too large or train withdrawn | Search for four people. River Mail has too few seats. Pick four seats on 1204 and add it to `off` before Hold seats. The booking stops and a link returns to the other trains. |
| 51–52 · Overnight arrival and resumed hold | Set `late` to `{"1204":40}` and `platform` to `{"1204":"2A"}` on the usual route. Arrival moves to 00:37 the next day. Release one hold, make another and open My journeys to resume it. |
| 53–55 · Four travellers | Use four made-up names, including accented letters or Devanagari. Review, book and check the PDF. A superscript +1 means the next calendar day in India. |
| 56–57 · In transit and completed | Move `ahead` past the actual departure, then past arrival. Refresh the ticket each time. The cancel option ends at departure. |
| 58 · Unknown ticket | Open `#ticket/SF-00000` or another account’s reference. The response gives no ticket details. |

## Rules

| Rule | Default | Effect |
| --- | --- | --- |
| `queue` | `0` | Initial number before a new searcher, capped at 100,000. Each elapsed second advances by the initial size divided by 12, rounded up. Changing the size restarts the queue. A browser that has been admitted can continue. Existing holds, tickets and refunds remain accessible. |
| `hold` | `300` | Seconds allowed for each new hold, at most 86,400 and never beyond departure. Zero disables new holds. |
| `taken` | `[]` | Seat IDs like `["1A","2D"]` apply across services. A qualified ID like `"1204:3D"` applies to only that train. An accepted hold is protected. |
| `late` | `{}` | Service number to minutes late, from 0 to 1,440. Departure and arrival move together. |
| `off` | `[]` | Service numbers withdrawn before departure. Their seats cannot be held or booked. Reading an affected future ticket records its cancellation and full refund. |
| `platform` | `{}` | Service number to changed platform. A platform is 1–99 with an optional letter. This additional rule makes a platform change independent of a delay. |
| `minutes` | `43200` | Sign-in lifetime supplied by town. |
| `idle` | Unset | Optional sign-in inactivity limit in minutes. |
| `slow` | Unset | Additional response delay in milliseconds. |
| `down` | Unset | `true` or a message temporarily closes the service. |
| `ahead` | `0` | Minutes added to the town clock. |

The 49 changes in `feed.json` cover each day from 29 December 2026 through 11 January 2027, with three or four changes daily. All times use IST. The plan includes short queues, small group reservations, a longer hold window, platform repairs, delays and withdrawals. Each temporary change is cleared by the end. Lists replace earlier lists, map entries merge and a top-level null clears its override.

## Network, accounting and decisions

- The original SVGs depict a train in a valley, a harbour, a mountain village and a fort. The railway mark and controls are local vector drawings.
- The six stops are Gulmohar (GMR), Neelport (NLP), Pinecross (PNC), Amberwadi (AMW), Chandlake (CDL) and Kesar Bay (KSB). Every ordered pair has four stable train numbers. Only the Pinecross–Amberwadi branch is weekends only.
- Each service has one 24-seat coach. Rows 1 to 6 have A and B to the left and C and D to the right. A and D are windows. An order covers one to four people and must have enough seats for everyone, or be entirely on the waiting list.
- Waiting numbers are stable identifiers for this train and date. Six fictional travellers are already in line. Each accepted group gets consecutive places. Issued numbers are never recycled. The simulation does not promote waiting-list tickets automatically.
- Every route and schedule comes from `pages/rail.js`. The server uses that same code to check dates, services, names, prices and totals. Calendar dates use the server’s India date, not the phone’s time zone. The timer uses elapsed browser time between server replies. The server rechecks the actual deadline for each review or booking.
- The default trip’s per-person fares are 54,850, 44,900, 31,900 and 63,550 paise in departure order. Each extra interval between stations in the listed order adds 1,250 paise and 12 minutes of travel. A single booking fee of 1,800 paise applies to the entire order. A voluntary confirmed-seat cancellation deducts 2,500 paise per person. A service cancellation or a waiting-list cancellation returns the whole total. Cancellation covers the full ticket and sends one fictional refund notice.
- Sign-in uses `keep: 'local'`. The tab saves station text, date, filters, selected seat IDs and traveller drafts in session storage. Names belong to the last account editing a hold. A different signed-in account starts its hold with empty names. A booking clears the completed draft.
- One active hold is allowed per account. A new selection replaces the previous hold only after passing validation. Another account cannot claim a held or sold seat. The town store performs its version check on the shared inventory and account together. Identical booking retries reuse the original receipt. Cancellation retries return the recorded amount.
- The shared row contains only the number counter, current holds and per-run sold-seat and waiting-number data. It contains no traveller names. Expired holds and inventory older than yesterday are removed during reservation calls. A 280,000-byte guard on the ASCII data prevents exceeding the shared limit. Each account keeps up to 100 tickets, discarding the oldest cancelled or past record first. If all 100 are current, another booking is refused.
- Ticket and journey refresh read the latest rules. Service cancellations are recorded when an affected ticket is read while the rule is active. There is no background worker. Cancelled records keep their final schedule and refund.
- The PDF writer uses standard PDF fonts with a tagged image and selectable text equivalent for names needing additional glyphs. Print uses a separate A4 stylesheet. These records are invalid for travel.

## Verification

Run `node try.mjs safar` from the repository root with Playwright and Chromium available. The test drives the actual forms, checks competing accounts and server validation, tests offline and expired-session recovery, and exercises both print and download. It writes 58 named states at 390 and 820 CSS pixels to `screenshots/`, plus a manifest and sample PDFs. It also checks page width at 360 pixels.

The version-one run passed 256 of 256 checks. All 116 state images were visually reviewed. Sample downloads and browser prints were checked as one-page PDFs, including a delayed overnight service with four travellers. The handover archive contains the source files, notes, feed and test. The test regenerates the local evidence files.
