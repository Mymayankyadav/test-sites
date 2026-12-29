# Dakiya

Dakiya is a made-up single-page mail service. The swift carries an envelope over the hills on the sign-in screen. Its original drawings, avatar portraits, PDF, calendar and mail all live in this directory. Mail stays in the simulator. No real names, addresses or files are needed.

## State, how to get there

Open the site in a fresh browser and choose a made-up name. For repeatable checks, set `arrive: []`, `full: 52`, `failing: false`, `ahead: 0`, `slow: 0` and `down: false`. The dated feed otherwise applies automatically.

| State | How to get there |
| --- | --- |
| Signed out | Open the site in a fresh browser. Enter a made-up name such as Neela. |
| Code sent | Choose **Send me a code**, open the linked postbox and copy the six digits back. The code works for five minutes. |
| Wrong code | Enter 000000 before entering the real code. The remaining attempts are shown. |
| Inbox and unread | Sign in with a fresh account. Exactly 80 fixed messages form 70 conversations, with 12 messages unread and five starred. A green dot and heavier text identify unread mail. |
| Endless list | Scroll toward the bottom. More conversations load in groups of 16, with a button as a fallback. The last letter is **Welcome to Dakiya**. Open it and return to keep your position. |
| Folder chooser | Tap the menu at top left on a phone. At 720 pixels and up, folders stay in a left column. |
| Starred | Tap a star on a row or inside a letter and open **Starred**. Remove the star to take the message out of this folder. |
| Read and unread | Open **Postcard from the hills**. Return to see the read state. Open it again and choose **Mark unread** from the toolbar. |
| Narrow the list | Choose **Unread**, **With files** or **All** above a folder. |
| Picture attachment | Open Tara’s **Postcard from the hills**. Tap the lake drawing to enlarge it, or the arrow to download the original SVG. |
| PDF | Open Prof. Dev Sen’s **Notes for Friday’s seminar**. Download the one-page, selectable-text PDF on paths and loops. |
| Calendar | Open **Saturday by the water**. Download the calendar appointment for 16 January 2027, 08:00–09:30 IST. |
| Long conversation | Open **The rooftop supper**. Expand any of the ten other messages or use **Show all** for the whole thread. |
| Reply | Choose **Reply**. The recipient and subject are filled in. Send a note and reopen the conversation to find it with the original letters. |
| Remote image blocked | Open **A city in two colours**. No picture is requested until **Show picture** is used. Reloading hides it again unless the setting is on. |
| Unsubscribed | Use **Unsubscribe** in The Indigo Post. Its existing letters remain. New arrivals from `press` are skipped. Use **Undo** there or **Subscribe** in Settings to resume future issues. |
| Bill | **December bill is ready** itemises 54 sample units at ₹6 each and ₹25 fixed. The total is ₹349.00, with nothing to pay. |
| Archive | On the seminar message choose **Archive**. In Archive, open it and choose **Move to inbox**. Its former folder now shows an empty state. |
| Deleted with Undo | Choose the bin in an open message. The confirmation offers **Undo** for eight seconds. Afterwards use **Trash** and **Restore**. A conversation moves together and each letter returns to its own former folder. |
| Search | Use the magnifier on mobile or the search field on a wider screen. Try `from:tara lake`, `has:attachment`, `is:unread`, `is:starred` or an attachment name. |
| Nothing found | Search for `NobodyWritesThisPhrase` and use **Clear search**. |
| New letter | Use **Write**, enter one made-up recipient such as `tara@pipal.test`, a subject and some text. |
| Validation | Try sending without a .test recipient, a subject, or any text or file. A specific hint appears and focus returns to the affected field. |
| Formatted text | Select text and use bold, italic and underline separately or together. The same styles appear on a saved draft and the sent message. |
| Files in a draft | Use **Attach** for a small PDF, PNG, JPEG, WebP, plain text or calendar file. Remove one with its cross. A ZIP or a group above 300 KB produces a hint. |
| Draft saved | Type, pause until **Draft saved**, reload, or choose **Save & close**. Open **Drafts** on another signed-in browser to see the same text, formatting and files. |
| Discard draft | Choose the bin while writing, then choose **Keep** or confirm **Discard**. |
| Sending | Set `slow: 1500`, then send a valid draft. The editor and Send stay disabled while the request runs. |
| Sent with Undo | Reset `slow: 0`. After sending, use **Undo** within eight seconds to reopen the draft with all its files. Allow the next send to finish and open **Sent** to read or download it. |
| Not sent | Set `failing: true` and send. The draft stays intact. Set `failing: false` and choose **Try again**. |
| New mail while reading | Open any letter, then set `arrive: [{"id":"post-1","from":"Kavi Ray","subject":"New ink","body":"The parcel came."}]`. Within one poll a notice offers to show the new mail. The existing letter stays open. |
| Nearly full | Set `full: 96` and wait for a poll. The warning links to storage in Settings. |
| Full | Set `full: 100`. Sending pauses but drafts can be saved. Lower it and retry. |
| Settings | Tap the account initials or choose Settings. Try compact rows, automatic picture display, the list of subscriptions and the two sign-out choices. |
| Loading | Set `slow: 1500` and use the refresh icon. |
| Site unavailable | Set `down` to a sentence while opening a letter. Clear the rule and choose **Try again** for the same letter. |
| No connection | Go offline before refreshing or while editing. Restore the connection and use **Try again**. An unsaved draft remains in the editor. |
| Signed out mid-letter | Set `ahead: 44000` before typing, wait for the automatic save to require a new sign-in, then reset `ahead: 0`. Sign in under the same name. Even after a reload the route, fields, formatting and files return. |
| Two editors | Open one saved draft in two independent browsers. Save changes in one and then the other. Use **Save a copy** in the second to keep both versions. |
| Missing letter | Open `#read?id=absent`. Return via **Back to inbox**. |
| Sign out everywhere | At the bottom of Settings choose **Sign out everywhere**. On the next request other sessions for this name also return to sign-in. |

## Rules

| Name | Default | Behaviour |
| --- | --- | --- |
| `arrive` | `[]` | A list of release IDs, short strings, or inline message objects. IDs are consumed once per person, including skipped subscriptions. |
| `failing` | `false` | Sending returns an outbox error. Reading and saving continue. |
| `full` | `52` | Simulated percent in use, rounded and clamped to 0–100. A warning appears at 90. At 100, sending pauses. |
| `minutes` | 43200 | Frame session duration in minutes. |
| `idle` | Frame default | Optional inactivity limit. As in other town sites, server calls count as activity. |
| `slow` | 0 | Added delay in milliseconds. |
| `down` | false | Simulate an outage, optionally with a sentence. |
| `ahead` | 0 | Advance the server clock by this many minutes. |

Use an inline object for immediate delivery. Its fields are `id`, `from` or `sender`, `address`, `subject` and `body`, `words` or `text`. A new ID means a new delivery. A plain string outside the fixed catalogue becomes both subject and text. Sender codes include `tara`, `prof`, `press`, `shop`, `club`, `theatre`, `chai` and `garden`. The last six are subscription senders. A matching newsletter address or display name works too.

## The fourteen-day plan

`feed.json` has 44 changes over 29 December 2026 through 11 January 2027 inclusive, in India Standard Time. Each date has three or four events. There are 37 original letters in `arrivals.js`, including the New Year rooftop gathering, a theatre rehearsal, the lake drawing group and a bird spotted near a footbridge. The plan also changes storage use and includes short, explicitly reversed interruptions to sending or speed.

The release lists are cumulative so existing accounts can collect missed letters after an absence. An account starts with the same 80 seed messages, then receives dated releases from the time it joined. Earlier catalogue releases are skipped. Inline rule messages work at any time. The most recent 120 supplied entries are examined per call. Expired or interrupted connections can retry without duplicate delivery.

## Decisions and limits

- All pages share one document. Hash routes include `#inbox`, `#starred`, `#drafts`, `#sent`, `#archive`, `#trash`, `#all`, `#search?q=lake`, `#read?id=m1`, `#write` and `#settings`. Sample message IDs m1 through m6 open the picture, PDF, newsletter, calendar, supper thread and electricity bill.
- The frame keeps sign-in in local storage. New-account message times are offsets from the server’s join time. The fixed correspondence, identities, prices in paise and art are generated or stored in code. Only individual changes are kept per person. Shared state is the empty object.
- The browser polls for arrivals and storage every three seconds while visible and idle between requests. Selecting the notice refreshes the inbox. Search matches all supplied words, sender, recipient, subject, text and filenames. Results group related letters. Trash is excluded from global search.
- The remote picture is simulated with a separate local asset. Every address is fictional and delivery stays in this account’s Sent folder. No external email or cross-account mail delivery occurs. Replies appear in the same conversation.
- Drafts store plain text runs with three style bits. The editor accepts plain-text paste and escapes received text. Limits are 180 characters each for the recipient and subject, 10,000 message characters, 600 runs and 12 saved drafts. A recipient must use the .test suffix. A file can stand in for a message body.
- Up to four files totaling 300,000 bytes are allowed per letter. The server checks decoded byte sizes, name, type and format headers. These checks identify the format without parsing the complete document. Original bytes are retained. The included SVG picture is a fixed local illustration. User-selected pictures are limited to raster formats.
- Each edit is cached in tab storage under the account and draft ID. After 480 ms of quiet the browser saves to the account. A version protects concurrent edits. Repeated sends of the same snapshot reuse the original receipt. The eight-second deadline is enforced by the server. Undo returns that exact snapshot to Drafts. Deleted messages remain restorable from Trash.
- The PDF, calendar, drawing and all interface art were created for Dakiya. All icons and portraits are local SVG drawings. The browser uses system fonts.


## Verification

Run `node try.mjs dakiya` at the repository root with Playwright and Chromium available. The final run passed **309 of 309 checks**. The test also exercises every transition in the dated plan independently of the current date, replays each change to check for duplicates, and confirms that no mail is kept in shared state.

The browser walkthrough wrote 116 JPEGs for 58 named states, one at each of 390 and 820 CSS pixels. Both widths of every state were visually inspected. The inbox also passed width checks at 360 and 480 pixels. The test checks the actual bytes of all three fixed downloads and a file sent from the editor, waits through the real eight-second send window, and covers account isolation, a slow save, expiry, offline retry and two-browser conflicts. Screenshots are generated under `screenshots/` and excluded from the delivery archive.
