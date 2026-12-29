# Meridian University

A made-up university portal. Use a fictional name and files. There are ten classic HTML pages with ordinary links, labelled forms, and tables. All dates and times are in IST. Sign-in stays in this tab. The notices page is public and the other student services require a postbox code.

## State and how to get there

For a clean walkthrough use a new made-up name during daytime. The dated feed changes deadlines, availability and marks. To isolate a state, set `night: false`, `closed: false`, `marks: {}`, `due: {}`, `edition: 6` and `desk: ""` outside the site and refresh. The examples below use a fresh account during the open registration period.

| State | How to get there |
| --- | --- |
| Signed out | Open `index.html`. Read public notices or choose My courses to see the sign-in form. |
| Code sent or wrong | Enter a made-up name such as “lin fern”. Choose Send code. Open its postbox in another tab. Try 000000, then enter the six digits in the message. Start over requests a new code when available. |
| Tab-only sign-in | Reload the original tab. Open the same address in a separate new tab without an opener. That tab needs its own code. |
| New notice | Sign in and open Notices. Unread entries show New. Raise `edition` from 6 to 7 and reload to publish the conversation circle. |
| Read notice | Open any entry. It is marked read on the account. Use Mark as unread to reverse it, or Mark all as read on the board. New only filters the list. |
| No matches | Search for “comets” or filter Assignments by Marked before any marks are released. Clear the search or filter to restore the list. |
| Courses and lecture notes | Open My courses and choose Topology, Algebra or German. Each has six PDF links, its tutor, teaching room, assignment links and class times. Open any downloaded file, select text and use its linked contents. |
| Open assignment | Open Assignments, then Open sets on a line. A fresh account has five days until the default deadline. Alternatively set `due: {"open-sets": 96}`. |
| Due tomorrow | Open Cosets in a cyclic group. Setting `due: {"cosets": 24}` also puts it on the following campus day. |
| Late | Open A postcard from Bonn, or set `due: {"postcard": -2}`. Hand in a file and look for the Late time stamp on the submission. |
| Draft kept | Enter a comment, choose Save draft, then reload. A file is optional for a draft. A fully saved file and comment are available from a second sign-in. Unsaved edits are kept in the original tab. |
| File missing or empty | Choose Hand in with no file, or select a zero-byte file. Read the adjacent message. |
| File too large | Choose a file of 262,145 bytes or more. The client and server both enforce the limit. |
| Wrong kind | Choose a picture or a document other than PDF or plain text. Renaming a text document to .pdf also fails the content check. |
| Right file | Choose a real PDF, such as the first course reader, or a UTF-8 .txt file under the limit. The form shows the name and size. |
| Sending with progress | Choose Hand in. The progress bar advances with the parts accepted by the server. A larger file or `slow: 300` makes this easier to see. |
| Broken off and resumed | Choose Pause while sending, reload the same tab and choose Resume sending. For an actual interruption, disconnect during transfer, reconnect and choose Try again. Accepted parts are retained. |
| Handed in | Finish sending. Read Version 1 and the submission time, download the original bytes by selecting the file name, or check the postbox. |
| Handed in again | On the same page, choose a different file under Replace submission. Save draft to leave Version 1 in place. Choose Hand in again to publish Version 2. Expand Previous versions to see earlier names and times. |
| Awaiting a mark or marked | Open Marks after handing in a file. Set `marks: {"open-sets":"9/10 · Clear proof."}` and refresh. Read the feedback on both pages. A marked assignment no longer accepts work. |
| Weekly classes and exam times | Choose Timetable, then Weekly classes or Exam sittings. A course’s Class times link filters the weekly table. Print timetable opens the native print dialog. |
| Registration open, step 1 | Choose Exams. Try continuing without selecting a subject, then choose one or more subjects. |
| Sittings and clash, step 2 | Select Topology and Algebra and keep morning Algebra. Review choices explains the overlap from 10:00 to 11:00. Switch to afternoon Algebra. |
| Summary, step 3 | Review the dates and rooms. Back preserves the choices. Confirm registration requires the checkbox. Return to this address after sign-in to resume a partially completed registration. |
| Registration closed | Set `closed: true` and reload Exams. Also try changing the rule immediately before confirming. Existing receipts can still be opened and printed. |
| Done, step 4 | Confirm registration. Keep the numbered receipt or print it. Return to Exams to see the registered papers. Timetable marks just the chosen sittings. |
| Taken back | Choose Take back registration on a current receipt. Cancel with Keep registration or confirm withdrawal. The invalidated receipt remains listed and a new registration may begin. |
| Lost confirmation | Break the connection after the server receives the confirmation. Choose Try again. A repeated confirmation returns the same receipt and sends no second message. |
| Idle warning | Leave a signed-in page untouched for eight minutes. The two-minute countdown appears. Choose Stay signed in to renew the session. |
| Signed out in a form | Leave the warning open until it ends, or move `ahead` forward by 11 minutes before saving. Sign in as the same person. The URL, typed comment, selected file and exam step are retained. Another name gets its own work. |
| Night closure | Set `night: null` and use `ahead` to reach 00:00–05:59 IST, or force `night: true`. The portal reports the next 6:00 opening. It checks again at opening or on Try again. |
| Loading, offline and unavailable | Use `slow: 2000`, block the portal request, or set `down` to a short outage message. Restore service and choose Try again. |
| Unknown course, assignment or receipt | Change the identifier in a detail address. The page links to the corresponding list. A receipt belongs only to its account. |

## Rules

| Key and default | Meaning |
| --- | --- |
| `idle: 10` | The town session expires after ten idle minutes. The local warning starts with two minutes left. |
| `due: {}` | Map an assignment ID to hours from the server clock. Negative values are past due. Each account anchors a value when it first sees it, so reloading does not move a deadline. Change the number for a new deadline, or remove the key to restore the default. |
| `closed: false` | Close exam registration and withdrawals. Reading and printing a receipt still work. |
| `marks: {}` | Map assignment IDs to up to 500 characters of tutor feedback. Removing an entry reopens the work. |
| `night: null` | Follow the campus clock. True forces a closure and false keeps the portal open for daytime tests. |
| `edition: 4` | Publish the first N of the 19 prewritten notices, newest first. |
| `desk: ""` | Optional short message from the student desk above the search form. |
| `minutes`, `slow`, `down`, `ahead` | Standard town session duration, latency, service interruption and clock offset. |

Assignment IDs are `open-sets`, `compactness` for Topology, `cosets`, `symmetry` for Algebra, and `postcard`, `directions` for German. Course IDs are `topology`, `algebra` and `german`.

## Design decisions

- The notices board, shield, campus clock tower and course illustrations are original SVG artwork. DM Sans and Lora are served locally. The font licences are in `pages/fonts/`.
- Three courses each have six original PDF readers. The 18 files cover 69 pages in total, from 2 to 12 per reader. Each has a linked contents page, document bookmarks, selectable text, a worked example, exercises and solutions. Mathematics uses selectable formulas. German uses sentence patterns and short translations. The supplied PDFs are ready to serve. To regenerate them, run `python readers.py` from this folder with Node, ReportLab, fontTools, fontconfig and DejaVu Sans installed.
- Each assignment starts with an 18:00 deadline on a campus day relative to the account’s first sign-in. “Due tomorrow” follows the calendar day in IST. Late uploads are accepted and labelled until marking. The server records the receipt time.
- One file of up to 256 KiB and a 1,200-character comment are allowed. Each upload request carries at most 16,384 base64 characters. The server checks the file name, type, declared byte count, part offsets and final content. A repeated part is safe. A PDF must have a PDF signature and an end marker. Text must decode as UTF-8 and pass the plain-text check.
- The tab keeps the source bytes while sending. The account keeps accepted parts, saved drafts, the latest submitted file and metadata for up to five prior versions. A different device can finish a fully saved draft. A partly sent file needs its original tab for byte-level resumption, or a fresh file selection on the other device. Marking or a newer submitted version stops a stale submission.
- Registration consists of subjects, sittings, review and receipt. One active receipt may include up to three subjects. The first sitting starts on 18 January 2027. Registration closes when the first exam begins. The timetable moves to the next four-week cycle after the Wednesday papers. An account keeps its twelve latest receipts. Shared state is only the next receipt number. Notices, courses, papers and assignments come from fixed code.
- Session time comes from the server. The warning uses elapsed time in the tab and never polls to renew an inactive session. Real interaction after the frame’s 30-second activity threshold can refresh it. Midnight to 06:00 IST is the daily maintenance window.
- The feed contains 44 changes over 14 days, 29 December 2026 through 11 January 2027, with three or four events each day. It includes new notices, desk messages, revised deadlines, two marking releases and a temporary registration pause.

## Verification

Run `node try.mjs meridian` at the repository root with Playwright and Chromium available. The browser walk pins the walkthrough to the first exam period using the server clock offset. It checks byte-for-byte downloads, interrupted uploads, account isolation, receipt retries and both forms of expiry. It captures 79 states at 390 and 820 CSS pixels, with an index in `screenshots/manifest.json`. Screenshots are generated locally and excluded from the release ZIP.
