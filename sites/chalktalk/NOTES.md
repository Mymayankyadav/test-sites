# Chalktalk

Chalktalk is a fictional maths discussion board for a phone browser. Anyone can read. A made-up name and a postbox code let a person save work across devices, publish, vote, follow questions and receive notifications.

## State, how to get there

For an isolated walkthrough set `moderate: false`, `pause: 0`, `closed: []`, `arrive: null`, `slow: 0`, `down: false` and `ahead: 0`. The dated plan can otherwise add answers or change these settings during a visit.

| State | How to get there |
| --- | --- |
| Signed-out reader | Open `#questions` in a fresh browser. The complete question bank, answers, public profiles and revision histories are available. |
| Numbered pages | Use the numbers under the questions. There are eight questions per page and five pages in the original bank. |
| Subject | Choose **Topology**, **Algebra**, **Analysis** or **Number theory**. Each starts with ten questions. On a wider screen these filters sit in the left column. |
| Tag | Tap **divisibility** on the question about consecutive squares. Three seed questions share that tag. |
| Search | Open the magnifier and search for `compact sets`. The search includes titles, subjects, tags, author names of questions, bodies, answers and comments. |
| Nothing found | Search for `no-such-question-here` and choose **View all questions**. |
| Question, answer and comments | Open **Does removing one point leave an interval open?** at `#question?id=q1`. Look at the two question comments, the accepted answer and its separate comment. |
| Person | Tap the author name on a question, answer or comment to read that person’s public profile and contributions. |
| Long thread | Open **Can we collect 120 different projections?** at `#question?id=q2`. The server sends ten answers at a time. Use the next arrow or `#question?id=q2&page=12` to reach the last batch. |
| Guest draft with preview | Choose **Ask a question**, enter a title, choose a subject and write an explanation. Try `How do we simplify $frac(1,n)$ when $n=2$?`. The live preview is below the form on phones and beside it on larger screens. Reload in the same tab. |
| Formula help | Tap a fraction, power, square root or index on the editor toolbar to insert its source at the cursor. Use **Math help** for the syntax and matrix example. |
| Incomplete or invalid post | Submit a short title, miss the subject or omit the closing dollar sign in a formula. The form explains what to correct. Incomplete work can still be saved. |
| Sign in | Tap **Sign in** or submit a guest draft. Enter a made-up name, follow **Open the postbox** and enter its six-digit code. Trying 000000 first shows the number of remaining attempts. |
| Account draft | After signing in, wait for **Draft saved**. Use the initials at top right to reopen it from **Saved drafts** on this or another device. |
| Signed out during writing | Set `ahead: 44000` while a signed-in writer is typing, then type again. The next save opens sign-in. Reset `ahead: 0` and sign in as the same person. The address, fields and preview are restored even after a reload. |
| Posting | Set `slow: 1100` before submitting a valid saved draft. The form shows **Posting…** and waits. Reset `slow: 0`. |
| Posted | Publish a valid question. It opens at its own address. Its draft disappears from the profile. |
| Thirty-second pause | Set `pause: 30` before posting a question. Immediately choose **Add a comment**. The editor counts down and allows typing while the server holds new posts. |
| Comment | Use **Add a comment** beneath either a question or an answer. The comment appears under that particular post. |
| Edit and previous versions | Open your own post, choose **Edit**, make changes and save. Use **Edited · v2** to compare the latest and earlier versions. Each revision keeps its original math source. |
| Two edits at once | In two tabs, open **Edit** on the same post before saving either change. Save one version, then submit the other. The second tab keeps its text and offers **Compare**. |
| Compare and update | Choose **Compare** to see the current version alongside the local draft. Choose **Update with my edits** to publish that draft as a further revision. Open **Edited · v3** for the three versions. |
| Follow | Sign in, open a discussion and choose **Follow**. Its new comments and answers appear in Notifications. |
| Answer | In a second browser, sign in under another name. Open the first person’s public question and choose **Write an answer**. Add the explanation and post it. |
| Live answer | Keep the first browser on that question. A notice offers to show the new answer without replacing the current page. Select it to open the correct batch and highlight the answer. |
| Live answer from a rule | Read question 1 and apply `arrive: {"question":"q1","words":"The removed singleton is closed in the real line. Its complement is open."}`. Wait for the notice, then choose **Show**. |
| Vote | On another person’s question or answer, use the upward arrow. Repeating the click removes your vote. Reload to check the score and your vote. |
| Accept answer | Return as the author of the question. On an answer select **Accept answer**. A green mark identifies the chosen solution. **Unaccept** removes the mark. |
| Bell | Open the bell before and after a reply. New items have a tinted background. **Mark all read** clears the counter. Each item links to its post. |
| Waiting for moderation | Set `moderate: true` before posting an answer or question. The author sees **Waiting for a moderator**. A separate browser cannot see it, even at the same address. |
| Published after review | Set `moderate: false`. The next server request releases the queue. Reload or use the live update link. Other readers can now see the post. |
| Closed question | Set `closed: ["q1",4]`. Open question 1 or 4 to see the lock and the read-only explanation. Reopen with `closed: []`. |
| Closes while typing | Start an answer to question 1 and then close that question by rule. The post button stops working, the explanation stays visible and the draft remains editable. Reopen to continue. |
| Discard | Tap **Discard** while drafting. Choose **Keep** or confirm **Discard**. |
| Deleted and brought back | Delete your question, answer or comment. Other readers lose access to the removed post. Use **Bring back** at the placeholder or from your profile. Restoring a question also brings back its conversation. |
| Loading | Set `slow: 1400` before navigating to the list. |
| Outage | Set `down` to a sentence while opening a question. Restore it to false and use **Try again** for the same address. |
| No connection | Go offline before navigating or while editing. Restore connectivity and choose **Try again**. The latest locally held draft is submitted for saving. |
| Missing or private item | Try `#question?id=absent`. Follow **Back to questions**. |
| Sign out | Tap your initials, then **Sign out**. Reading remains available and account actions ask for sign-in. |

## Rules and dates

| Rule | Default | Effect |
| --- | --- | --- |
| `moderate` | `false` | When true, new questions, answers and comments wait privately for review. Returning it to false releases the queue. Edits use their own revision checks. |
| `pause` | `0` | Minimum seconds between a person’s new submissions. It applies to questions, answers and comments. Editing, reading and saving drafts remain available. |
| `closed` | `[]` | Question IDs with or without the q prefix. The rule blocks new answers, comments and edits. Reading and voting remain available. |
| `arrive` | `null` | One `{question, words}` object. A public, open question receives one simulated answer per distinct question and text combination. Valid math source is supported. |
| `minutes` | `43200` | Lifetime of the frame’s local sign-in. |
| `idle` | Frame default | Optional inactivity limit in minutes. Visible-page polls count as activity. |
| `down` | `false` | An outage, optionally with a short explanation. |
| `slow` | `0` | Extra delay per request in milliseconds. |
| `ahead` | `0` | Minutes added to the server clock. |

The first plan runs 29 December 2026 through 11 January 2027 inclusive, with 46 changes in India Standard Time. There are three or four changes a day, 22 worked follow-up answers, short moderation shifts, closings and reopenings, and temporary changes in posting speed. The frame applies the latest rule values when the server receives a request. A release takes effect when that arrival is active during a request. Repeated polls leave it at one copy. A later arrival replaces the active rule. The last step clears the queue and restores open discussion.

## Mathematics and implementation choices

- The initial bank has 40 questions, 159 answers and 42 comments. Everyone receives the same public starting material. The four subject families include metric spaces and connectedness, elementary linear algebra and polynomials, limits and calculus, and elementary sums, divisibility and counting.
- Question 2 uses 120 distinct nonnegative primitive direction vectors. For each nonzero column u we form the matrix whose entries are the products of the coordinates divided by the squared length. It is symmetric, fixes u and kills its perpendicular line. The generated answers use six derivations, including an orthogonal basis, a unit vector and subtraction of the normal projection.
- Mathematical notation is converted to native MathML. Surround a formula with dollar signs. Powers use `^`, indices use `_`, braces group expressions, and the commands `sqrt(x)`, `frac(a,b)` and `matrix(1,2;3,4)` build roots, fractions and matrices. The preview and server share the same parser. Titles and tags are plain text. This is a small notation language with syntax checks. It does not verify the mathematical truth of user submissions.
- Authors may use 125 title characters, 26 tag characters and up to 3,500 body characters. Comments allow 600 characters. Individual formulas allow 420 characters and 18 nested levels. Long expressions can scroll inside their own line.
- An account can hold 20 drafts, keyed by the action and target. A tab copy is written as the user types. Authenticated drafts save after 480 ms of quiet. Guest drafts stay in the tab and can be carried into sign-in. A post requires a separate submit action after sign-in.
- One active upvote is allowed per account and other person’s post. The asker may select one accepted answer. Author-only deletion is reversible. Revision history is preserved and two edits starting from different versions cannot silently overwrite each other.
- Questions have IDs such as `q1`, answers `a1` or `a2-120`, and comments `c1`. Real account identifiers are separate from fixed fictional author IDs. The browser polls about every 3.2 seconds on active pages. The server keeps 180 recent notification events and 30 recent submission receipts per account for retries.
- Fixed lessons and drawings are outside shared storage. Shared memory holds new posts, changes, vote totals, revision history and activity. A 285,000-byte UTF-8 check precedes the commit. The server refuses oversized changes, leaving the original board intact. Saved drafts, follows, votes by the individual and the bell’s read position belong to the account.
- All artwork and icons are original local SVG. The site uses local system fonts. All visible times use the server clock and India Standard Time.

## Verification

The final `node try.mjs chalktalk` run passed 336 of 336 checks. The browser walkthrough covers 60 states. Each was captured and visually inspected at both 390 and 820 pixels wide. The question list also fits at 360 and 480 pixels. The test regenerates the 120 JPEGs and their manifest under `screenshots/`. The source archive omits this directory.

The checks include two accounts in separate browsers, publication after review, retained drafts through sign-in expiry and loss of connection, the server’s exact 30-second posting deadline, receipt replay, a conflicting edit across two versions and every change in the dated plan. They verify the 120 projection matrices and parse every original post. The worked solutions have also been reviewed by hand.
