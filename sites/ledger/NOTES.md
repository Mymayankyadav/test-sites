# The Ledger

A newspaper about an entirely invented town. Every article, person, event, advertisement and illustration is made up. It has conventional pages, a newspaper masthead, a metered reading allowance, a local code-based account and a subscription that never takes payment.

## Addresses

| Address | Purpose |
| --- | --- |
| `index.html` | The current edition; links and section filters. |
| `article.html?id=river-minute` | A story at its own address. Substitute any current article ID. |
| `article.html?id=three-streets&part=2` | A specific part of the three-part story. |
| `print.html?id=three-streets` | The complete authorised story in a print layout, including all three parts. |
| `rss.xml` | A local RSS file for the opening edition. |
| `ad.html` | A self-contained, plainly labelled made-up advertisement used in frames. |

## State, how to get there

Start a fresh browser context for an untouched consent choice and reading meter. For isolated state checks, set the site rules to their defaults first; the dated feed otherwise changes them automatically.

| State | How to get there |
| --- | --- |
| Cookie question | Open the front page in a fresh browser. The question offers Allow all, Only needed and Choose. |
| Only needed, remembered | Choose Only needed, reload and open another page. The choice persists. The footer can reopen the choices. |
| All allowed, remembered | In a fresh browser, choose Allow all and reload. |
| Choose cookie categories | Select Choose, set the two optional categories and save. Reopen the footer control to inspect the saved choice. Needed storage stays enabled. |
| Loading | Open a page while the server has `slow: 1800`. A loading message remains visible until the response. |
| Front page and section | Open `index.html`, then follow a section link. |
| Nothing in a section | Open `index.html?section=NothingHere` to get a clear empty state and a way back. |
| First free story | Open `article.html?id=night-tram` with a fresh browser and default `free: 3`. The meter records one distinct story. |
| Three free stories | Read three different current IDs. A repeated visit, a reload, another part or a print view does not spend a second credit. |
| Anonymous wall | Try a fourth distinct current article. Its title and description remain visible; the body is withheld by the server. |
| Five more after sign-in | From the wall, sign in through a made-up name and its postbox code. The account inherits the three browser reads and can read five further distinct stories, eight altogether. |
| Signed-in wall | After eight distinct stories with the default allowance, try another. A made-up subscription is offered without payment. |
| Subscriber access | Use the subscription button while signed in, or put the account name in `subscriber`. All current stories open. |
| Signed out while writing | Type a comment, expire the sign-in using `minutes` or `ahead`, then try to post. Sign in again at the same article; the draft remains available. |
| Hindi story | Open `article.html?id=hindi-library`. The text is original Hindi, with a bundled Devanagari font. |
| German story | Open `article.html?id=german-canal`. The body is original German. |
| Table and drawn chart | Open `article.html?id=market-count`. The table and local SVG chart use the same invented numbers. |
| Three-part story | Open `article.html?id=three-streets`; use the part links. There are three parts but only one meter entry. |
| Twenty-picture story | Open `article.html?id=twenty-windows`, then scroll through twenty different original illustrations with captions. |
| Pictures arriving later | Scroll towards pictures outside the initial viewport. Their local images are loaded later, with useful alternative text. |
| Live story | Open `article.html?id=river-minute` and keep it open. Its live note changes at the next twenty-second server-clock boundary. |
| Long read and sticky boxes | Open `article.html?id=roof-garden` and scroll. Reading tools and appropriate page boxes remain available while scrolling. |
| Framed advertisement | Open an article and inspect the advertisement frame. It loads the local `ad.html` and clearly says that it is made up. |
| Newsletter after twenty seconds | Keep a reading page open for twenty seconds. The newsletter box appears when another modal does not need attention. |
| Newsletter validation | Try a real-domain address in the newsletter form. It asks for a made-up `.test` address. Use `reader@example.test` to complete the simulated signup. No real email is sent. |
| Correction | Set `corrections: {"market-count": "Correction: a made-up editorial note."}` and open that article. |
| Article taken away | Set `removed: ["night-tram"]` and open that address. The withdrawal explanation appears and the body and comments are unavailable. |
| Article restored | Set `removed: []` and revisit the same address. Existing reading access is preserved. |
| Comments open | Read a story with `commentsClosed: []`. The discussion can be read; signing in permits posting. |
| Comment validation | Submit an empty comment, or one longer than 600 characters. The server provides a specific hint and does not publish it. |
| A comment of your own | Sign in, read the article and post a short made-up comment. It appears with the account name and the own-comment indicator. |
| Comments closed | Put that article ID in `commentsClosed`. Existing comments remain readable, but a new comment is refused without losing the draft. |
| Print view | Follow the Print link. The server authorises the same article once; a three-part story is supplied in full for printing. |
| RSS | Follow the footer RSS link to the local XML file. |
| New prepared story | Add `lantern-walk` or `quiet-post` to `released`; it joins the current edition. It is not accessible before release. |
| Breaking banner | Set `breaking` to a short sentence. It appears on the edition, article and print pages. Clear it with an empty string. |
| Server unavailable | Set `down: "The edition is being updated. Please try again."`. The page explains the problem and offers Try again. Restore `down: false` and retry. |
| Connection lost | Take the browser offline during a request. Try again is shown. Comment and form drafts remain available when the connection returns. |

## Rules

| Rule | Default | Meaning |
| --- | --- | --- |
| `free` | `3` | Number of distinct stories available before sign-in. A signed-in reader gets this number plus five. |
| `subscriber` | `[]` | Made-up account names with all current articles open. The list replaces earlier lists. |
| `breaking` | `""` | A notice above all newspaper pages; an empty string removes it. |
| `corrections` | `{}` | Article ID to editorial-note text. A feed can replace a note or remove a key with `null`. |
| `removed` | `[]` | Article IDs temporarily withdrawn from reading and commenting. |
| `commentsClosed` | `[]` | Article IDs whose discussions remain readable but accept no new comments. |
| `released` | `[]` | Prepared future article IDs that have become available. Preserve earlier releases when replacing this array. |
| `minutes` | Frame default `43200` | Maximum sign-in duration in minutes. |
| `idle` | Frame default | Optional inactivity limit in minutes. |
| `slow` | Frame default | Additional server delay in milliseconds. |
| `down` | Frame default | `true` or explanatory words make requests unavailable. |
| `ahead` | Frame default | Server clock offset in minutes, useful for expiry and live-update checks. |

## Editorial inventory

The fixed articles live in `content.js`, outside `pages/`. They are not bundled into the browser. All illustrations, fonts and page files are local.

| ID | Form |
| --- | --- |
| `river-minute` | A live notebook with eight prepared notes, one selected every twenty seconds. |
| `market-count` | A reported feature with an exact table and drawn chart. |
| `three-streets` | One story in three linked parts. |
| `twenty-windows` | A picture feature with twenty distinct illustrations. |
| `hindi-library` | A Hindi feature. |
| `german-canal` | A German feature. |
| `night-tram` | A transport feature. |
| `roof-garden` | The longer feature, roughly two thousand words. |
| `repair-room` | A community feature. |
| `paper-museum` | A culture feature. |
| `lantern-walk` | A prepared future feature, released on 30 December. |
| `quiet-post` | A prepared future feature, released on 2 January. |

## Decisions

- Reading allowance counts distinct article IDs, not requests. Parts and printing are the same article. The front page and metadata do not use an allowance.
- Sign-in merges the current browser’s read IDs into the person’s account. The account and browser keep their read history through sign-out. Already opened stories can be reread even after the limit or a temporary reader pass changes.
- A subscriber has unrestricted current-article access. The demo subscription requires sign-in, is clearly made up, has no payment and no renewal, and lasts until the test account is reset. Rule-based promotional access can end independently.
- A paywall or withdrawn-story response contains only whitelisted metadata and state information. It contains no article paragraphs, part bodies, gallery, table or chart. Protected bodies are supplied by the server only after access is granted.
- Normal multipart responses contain the current part’s paragraphs and a title-only contents list. `print=1` adds `printParts`, containing all parts after the same single access check.
- Read length counts whitespace-delimited words in the full article body, including all parts. The displayed reading time is an estimate of one minute per 220 words, rounded up. Captions and table cells are not included in that estimate.
- Live notes use the supplied server `now`, never a server-local clock call. The eight-note cycle repeats; each update carries its twenty-second slot time and next change time.
- A comment textarea is temporarily locked while its post is pending, so a successful reply cannot clear newly typed words. It unlocks after failure and retains the draft; after success the new form is ready for another comment. An expired sign-in immediately clears the cached subscription label.
- Comment posting needs sign-in and prior access to an available article. Subscribers may post directly. All text is rendered as text, and no rich HTML from a comment is accepted.
- The shared record holds at most the latest 160 comments, each at most 600 characters, and one numeric counter. A second ceiling removes the oldest comments if the UTF-8 JSON exceeds 240 kB, including for Hindi or other multibyte text. This keeps it below 300 kB. Read lists, newsletter preferences and demo subscriptions live in bounded browser/person data.
- Newsletter addresses must end in `.test`. Nothing is sent outside this made-up site; a signed-in reader can receive a confirmation in the existing fake postbox.
- Consent controls keep the choice in `localStorage` under `ledger.consent`, with `all`, `needed` or `custom` and the two optional category booleans. Needed storage preserves the reading meter, account and choices; optional categories are fictional preferences, not a connection to real advertising or analytics services.
- The advertisement is a local frame with no purchase or tracking destination. Picture loading and the newsletter timer are deliberate browser states, not external dependencies. The newsletter uses twenty seconds from the session’s first entry, waits while a consent or sign-in modal is open, and remembers dismissal or signup in local storage.
- When rules are edited while a person is reading, the next server request sees the new rules. Already loaded article text is not retroactively erased until the page refreshes or polls again.

## Server API

| Call | Result |
| --- | --- |
| `GET /edition` | Article metadata, `breaking`, `meter`, `now`. |
| `GET /article?id=<id>&part=1` | `article`, `access`, `paywall`, `removed`, `part`, `parts`, `meter`, `correction`, `commentsOpen`, `live`, `breaking`, `now`. Gated results have metadata only. |
| `GET /article?id=<id>&print=1` | The same authorisation; a multipart full response also has `article.printParts`. |
| `GET /comments?article=<id>` | `comments`, `open`, `now`, after a read-access check. Comments carry `id`, `article`, `who`, `words`, `at`, and `mine`. |
| `POST /comments` with `{article, words}` | Publishes a valid comment and returns the updated discussion. |
| `POST /newsletter` with `{email}` | Validates a made-up `.test` address and stores the simulated signup. |
| `POST /subscribe` | Opens all stories for the signed-in demo account, without payment. |

`meter` contains `used`, `limit`, `remaining`, `signedIn`, `subscriber` and the distinct `reads` list. A subscriber’s `remaining` is `null` to represent unrestricted access. Article metadata includes `wordCount`, `readMinutes` and `partsCount`.

## First fourteen days

`feed.json` contains 47 scheduled changes from 29 December 2026 through 11 January 2027, inclusive. Every timestamp is India Standard Time. Each day has three or four changes; the quieter days have later starts, short moderation pauses and no major front-page event.

The sequence releases both prepared future features, adds editorial clarifications, briefly withdraws and restores two articles, varies the breaking banner, pauses and reopens discussions, and offers short extra-reading promotions. Two explicitly made-up account names, `paperfriend` and `canalreader`, receive temporary rule-based reader passes. The final step ends those promotional passes while leaving personal demo subscriptions intact.

## Validation

Run `node try.mjs ledger` from the repository root. The site’s `test.mjs` exercises the reading, consent, subscription, language, media, comments, printing, live-update and failure states through a real browser. Each demonstrated state is captured at 390 and 820 pixels for inspection before hand-in.

Verified on 29 December 2026 with Chromium through the repository’s Playwright harness: **186 of 186 checks passed**. The run observed the real twenty-second newsletter delay and a real server-clock live update, scrolled through all twenty delayed gallery images, checked the exact three-free-plus-five reading allowance, and confirmed that rereads, parts and printing do not spend extra credits. Both mobile and tablet reading controls remained visible midway through an article.

Comment checks include protection while a submission is pending, an expired sign-in with the draft retained, restoration after signing in again, a failed connection with editing re-enabled, and one successful post after Try again. The signed-out meter immediately reflects the expired account state.

The final **41 states have 82 JPEG pictures**, listed in `screenshots/manifest.json`, at literal widths of **390 and 820 pixels**. Every state pair was visually inspected. Language articles, the table and chart, all three parts, the complete twenty-picture gallery and the print page have full-page captures; dialogs and repeated state changes use focused viewport captures. All page files and assets match the tested build, and the complete site folder is below **6,000,000 bytes**.
