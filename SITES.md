# Made-up websites: how one is made, and which ones are wanted

They are for trying a phone browser: real pages, real accounts, a real server, and everything in them made up. A site is good when it behaves like the real sites of its kind, in every state it can be in.

## How a site is made
One folder, `sites/<name>/`, and nothing outside it:
- `site.js`: its server. `export default { name, title, words, keep, rules, start(), call(c) }`. `sites/wall/site.js` is the smallest example and shows everything `call` gets: `method, path, query, body, now, random(), rules, who, browser, person, shared, need(), refuse(status, words, more), mail(to, words)`. What you change in `browser`, `person` and `shared` is kept; after `refuse` nothing is kept.
- `pages/`: its pages, as they are. `pages/index.html` is the start. Load `town.js` (from a deeper page `../town.js`); `frame/town.js` says what it can do: `town.get`, `town.post`, `town.askCode(name)`, `town.giveCode(code)`, `town.signOut(everywhere)`, `town.me`, `town.on(...)`, `town.postbox(name)`.
- `test.mjs`: its ways by hand with a real browser, one per state. `NOTES.md`: a table "state, how to get there", the rules, and what you decided yourself.

Accounts are ready: a made-up name, and a code that arrives in the postbox. `keep` says where the browser keeps the sign-in: `local` (stays), `tab` (until the tab closes), `cookie`.
Rules can be changed from outside while somebody uses the site. Ready for every site: `minutes` (how long a sign-in lasts), `idle` (minutes without use until it ends), `slow` (ms), `down` (true or words), `ahead` (minutes its clock is ahead). Add your own, with their defaults in `rules`.

## How a site lives on
Real sites change all the time. `sites/<name>/feed.json` is a plan of changes with times (IST), and the server follows it by itself:
`[{ "at": "2026-12-30 17:20", "rules": { "prices": { "nila-5": 3899900 } }, "why": "evening sale" }]`. A later step changes only the keys it names, `null` takes one away. Things that appear later (an article, a phone, a letter) already lie in the site and are opened by a rule.
- With each site comes a feed for its first 14 days: several changes a day at believable times, small and large ones, quiet days too.
- After that the sites are kept alive the same way: a new feed, new contents, and now and then a new version with another look at the same addresses, as real sites do. Hand these in like a site: `feed-<name>-2.json` or `site-<name>-2.zip`, always with the next number.

What holds for all:
- Phone first: 360 to 480 wide, and good at 820. Texts are short, plain English. Each page says that the site is made up.
- A name, a look and pictures of its own (drawn as SVG or made by you). Everything lies in the folder, under 6 MB; addresses inside begin without a slash.
- Fixed things (products, trains, articles) are made in code, always the same; `shared` holds only what changes, under 300 kB.
- Time comes from `now`, chance from `random()`. Money is in paise. All mathematics in it is right.
- A page tells in words what happens: loading, nothing found, not possible and why, no connection with "Try again", signed out with a way back to the same place and nothing typed lost.

Done means: `node try.mjs <name>` is all right, `test.mjs` walks through every state of the card, and you have looked at pictures of each state at 390 and 820 wide. Then zip `sites/<name>/` as `site-<name>-1.zip` and hand it in as your start message says.

## The cards

### 1. mobilemela, gadgetgully, yantrabazaar: three phone shops
The same 12 made-up phones in all three, each shop with its own prices. Pages: list with search, filter and sort; a phone with pictures, colours and memory; cart; checkout without paying; my orders; wish list.
Each is built in its own way. Mobile Mela: plain pages with links, each phone has its address, the price is simple text. Gadget Gully: one page that draws itself, contents come late, the price stands in parts (₹, 41, 999) between other numbers (old price, monthly price). Yantra Bazaar: own elements with shadow DOM, sheets, the price appears after choosing colour and memory.
States: normal price; sale with a countdown; price lower or higher since the last visit; price only for signed-in people; two left; sold out with "Tell me"; phone no longer sold; cart empty, filled, a price changed since it was put in; coupon that fits, that doesn't, that is over; ordered, on its way, delivered, cancelled.
Rules: `prices` {phone: paise}, `stock` {phone: number}, `gone` [phones], `sale` {phone, until, paise}, `hidden` true.

### 2. meridian: the portal of a made-up university
`keep: 'tab'`, `idle: 10`: a warning with a countdown two minutes before the end, "Stay signed in", and after the end the way back to the same page. Classic pages with tables and forms.
Pages: notices; my courses (Topology, Algebra, German); a course with lectures and 6 real PDFs of 2 to 12 pages (text one can select, formulas, a table of contents); assignments; hand in a file with a comment; marks; timetable; registration for an exam in four steps with a summary and a receipt.
States of an assignment: open, due tomorrow, late, draft kept, handed in, handed in again, marked. Files: right, too large, wrong kind, sending with progress, broken off and gone on. Registration: open, a clash of two exams, closed, done, taken back. Notices: new, read. At night: closed until 6:00.
Rules: `due` {assignment: hours from now}, `closed` true, `marks` {assignment: words}.

### 3. dakiya: mail
One page that draws itself. 80 messages for each new person, always the same ones: people, shops, newsletters, a professor, bills without real data.
Pages: inbox (endless list), message, conversation, search, write (formatted text, attachments, draft kept while typing), folders, settings.
States: unread, starred, with a file (PDF, picture, calendar), long conversation, a message with a remote picture not yet shown, nothing found, draft, sending, sent with "Undo" for 8 seconds, not sent with "Try again", deleted with "Undo", new mail arriving while one looks, box nearly full, a sender unsubscribed.
Rules: `arrive` [messages that arrive now], `failing` true (sending doesn't work), `full` percent.

### 4. safar: train tickets
Pages in steps: from and to with suggestions while typing, a calendar of its own, trains with filter and sort, seats as a drawn plan, travellers (made-up names), summary, ticket (one page to print and a PDF), my journeys.
States: no train that day; many left; few left; waiting list with a number; a seat taken while one chooses; seats held for 5 minutes with a countdown; time over; a queue at the start ("214 before you") that moves; booked; delayed; platform changed; cancelled with the money that would come back.
Rules: `queue` number, `hold` seconds, `taken` [seats], `late` {train: minutes}, `off` [trains].

### 5. chalktalk: questions and answers about mathematics
Formulas as MathML. 40 questions with answers, all of them right mathematics (topology, algebra, analysis, number theory). Pages: list with tags and numbered pages, question with answers and comments, ask, answer, edit, person, search, bell.
States: signed-out reader; writing with a preview and a kept draft; signed out in the middle of writing; posted; waits for a moderator; "you can post again in 30 seconds"; edited with the older versions; voted; accepted answer; closed question; deleted with "Bring back"; a thread with 120 answers that comes in parts; new answer while one reads.
Rules: `moderate` true, `pause` seconds, `closed` [questions], `arrive` {question, words}.

### 6. ledger: a newspaper
Articles of 300 to 2500 words, all made up: one in Hindi, one in German, one with a table and a drawn chart, one in three parts, one with 20 pictures, one that changes every 20 seconds.
States: cookie question (all, only needed, choose) and its memory; three free articles, then a wall, five more after signing in, all for subscribers; a newsletter box after 20 seconds; boxes that stay while scrolling; made-up advertising in frames; pictures that come late; correction added; article taken away; comments open, closed, a comment of one's own; print page; an RSS file.
Rules: `free` number, `subscriber` [names], `breaking` words on top of all pages.

### 7. lanternhall: films, sound and downloads
Six short films made by you (moving shapes, a clock in the picture, a spoken or played sound), as mp4 and webm, with subtitles in English and Hindi, chapters and a picture for each; two pieces of sound; a player with its own buttons, a second player in a frame, a list that plays on, full screen, picture in picture, speed.
States: not started, playing, waiting for data, paused, at the end with the next one coming in 8 seconds, not available, only for signed-in people after 5 seconds, "go on at 0:12" on another device, sound off at the start; downloads: small, large (5 MB), with a name in Hindi, a zip, a link that has ended.
Rules: `gone` [films], `locked` [films], `slow`.

### 8. nagarseva: a town office with every kind of form
An application in six steps with all kinds of fields: text, long text, number, date, time, range, colour, choices, many choices, file, camera, place with suggestions, fields that appear by an answer, a signature drawn with the finger, a table with rows one adds. Then summary, reference number, "Where is my application?", messages of the office.
States: empty, half filled and kept for later, each field with its own hint when something is missing, two fields that must fit together, file too large, saved on another device meanwhile, sent, being read, a question of the office with an answer from the person, granted, refused with a reason, taken back.
Rules: `stage` {reference: stage}, `ask` {reference: words}, `holiday` true.

### 9. rasoirocket and thalitide: the second and third food shop, brought over
They exist in `src/shops/` and run on the small server (`node serve.mjs`). Dabba Dash is already on the internet: `src/shops/dabba.js`, `src/assets/dabba.client.js`, `src/engine/people.js`, `pages.mjs`, `server/town.js`. Do the same for these two, with their own words and look for signing in. Rasoi Rocket keeps its sign-in in a cookie, and "Only needed ones" keeps it only until the browser closes. Thali Tide keeps its real page loads: a small page asks the server for the finished page and shows it, forms are sent the same way (`x-go` names the next address), and the sign-in lasts as long as the tab. All old checks stay right (`node test/run.mjs`), and `test/town.mjs` gets the same ways for both. This card changes shared files: hand in all changed files in one zip.
