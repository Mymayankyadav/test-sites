# Nagar Seva

A fictional town office for trying a browser. The application asks to use a made-up shared space for a gathering, stall or repair. Names, addresses, files, signatures, decisions and permissions are all made up. There is no payment and no real permit.

## Pages and form

The application uses one page with direct hash addresses. `#apply/1` through `#apply/6` are the six form steps; `#review` is the summary. The dashboard lists the person’s applications and the three labelled practice cases. Tracking a reference opens its saved snapshot and office messages.

| Step | Fields |
| --- | --- |
| 1. About you | Made-up name, `.test` email, ward and address. |
| 2. Your plans | Purpose, activity name, description, amplified-sound choice and the conditional sound plan. |
| 3. Date and time | Calendar date, start time, end time, attendees and noise-level range. |
| 4. Place and facilities | Place suggestions, facilities checkboxes and banner colour. |
| 5. People helping | A table with one to six rows, each with a made-up name and role. |
| 6. Files and consent | Supporting attachment, optional camera photo, finger-drawn signature and declaration. |
| Summary | Review all six steps, then send a made-up application. |

## State, how to get there

For isolated checks, use default site rules first. The dated feed otherwise changes the office notices and practice cases automatically.

| State | How to get there |
| --- | --- |
| Empty application | Start a new application in a fresh browser. All required fields have labels; no real name or document is needed. |
| A hint for each missing field | Try to continue without filling a step. The shared validator returns a hint under each relevant field. |
| Made-up email required | Enter an address ending in a real domain, then continue. Use `reader@example.test` instead. |
| Conditional field hidden | Choose No for amplified sound on step 2. A sound plan is not required. |
| Conditional field shown and required | Choose Yes. Leave the sound plan empty, then continue; the field explains what it needs. |
| Invalid calendar date | A malformed or impossible date is rejected by the shared/server validator. A calendar date has no hidden “today” cutoff. |
| Start and end do not fit | Choose an end time at or before the start time. The end-time hint explains that this is a same-day application. |
| Number and range | Enter a whole attendee count from 1 to 120 and select a noise level from 1 to 5. |
| Place suggestions | Type part of a venue name, then choose the matching suggestion. Both its ID and displayed name are kept. |
| Place and group do not fit | Choose Canal Reading Room and more than 24 attendees. The form asks for fewer people or a larger place. |
| Many facilities selected | Choose water, power or access in any combination. None must be selected on its own. |
| Colour field | Choose a banner colour; its six-digit hexadecimal value is stored with the application. |
| A helper row added | Add another row and fill its name and role. Up to six rows are allowed. |
| Helper row incomplete | Leave one helper’s name or role empty. The hint identifies that particular row and field. |
| Half-filled and kept locally | Fill part of a step and move away or reload. The browser’s local draft remains available. |
| Save to an account | Sign in using a made-up name and its postbox code, then explicitly save the current work. Incomplete fields may be saved as a draft. |
| Saved for later | Open the same account again and load its saved draft, including its step and file bytes. |
| Saved on another device | Open two independent browsers with the same account. Both load the same revision. Save in the second, then try to save in the first. A 409 conflict returns the newer saved draft without replacing either version silently. |
| Keep local work after conflict | Choose Keep mine after reviewing the conflict. The client sends the unchanged local data with the newly observed remote revision. Another intervening save produces another conflict. |
| Load the other device’s draft | Choose the saved version in the conflict display. This is an explicit choice, not an automatic overwrite. |
| Required attachment | Reach step 6 without a supporting file. It asks for a PDF, PNG or JPEG. |
| Wrong attachment type | Try a text or other unsupported file. The field explains the allowed formats. |
| File too large | Choose a file larger than 180,000 bytes. The field explains its limit. |
| Two files too large together | Use an attachment and camera image whose combined actual size exceeds 300,000 bytes. The photo field explains the combined limit. |
| Camera photo | Choose or capture a PNG, JPEG or WebP photo. It is optional and uses the same per-file limit. |
| Actual file contents checked | A file whose declared size, data URL type, extension or PDF/image header does not match its bytes is rejected. Renaming a text file is insufficient. |
| Signature empty or only a tap | Continue without a drawn stroke. The signature hint asks for a small drawn mark. |
| Signature drawn | Draw at least three points with a nontrivial stroke inside the box; the normalised points are stored. |
| Declaration missing | Leave the declaration unticked. The form asks for confirmation that all details and files are made up. |
| Summary | Finish all six steps and review the complete data and selected files before sending. |
| Sent | Submit a valid form. A new global reference, starting at `NS-2001`, is shown. The saved draft is reset atomically. |
| Repeated submit after a lost reply | Retry the same submitted revision and data. The server returns the same reference with `duplicate: true`, without another case or notification. |
| Being read | Set `stage: {"NS-2001": "reading"}` for the submitted reference, or open the default practice case `NS-1041`. |
| Office question | Set `stage` to `question` and `ask` to a short question for that reference, or open default practice case `NS-1042`. |
| An answer from the person | Type a reply and send it. The application returns to reading and retains both the question and the answer. |
| Same question remains answered | Keep the same `ask` text and a `question` rule after answering. The case still shows reading; that same question does not reopen. |
| New question | Change the `ask` text. It becomes a new unanswered question. |
| Question changed while writing | Type against the displayed question, then change `ask` before Send. The server returns the current question and leaves the reply unapplied; review it and explicitly send again. |
| Old answer retried after a new question | Replay the previous question and answer after a new question arrives. The old reply is acknowledged as a duplicate; it is not attached to the new question. |
| Granted | Set that reference’s stage to `granted`. The message says this is a made-up permission with no legal effect. |
| Refused with a reason | Set stage to `refused`, optionally with `reasons`. Default practice case `NS-1043` shows a specific safety-inspection reason even without an override. |
| Taken back | Withdraw a sent, reading or question-stage application. Its snapshot and reference remain, but processing stops. |
| Withdrawal stays final | After withdrawal, even a later external `granted` rule cannot reopen the application. |
| Holiday | Set `holiday: true`. The office notice explains that staff are away while online drafts, applications and answers remain accepted. |
| Signed out while editing | Expire the sign-in during a save or submission. Sign in again without leaving the current form; local edits and selected files remain available. |
| Loading or slow request | Set `slow: 1800` and open or save a page. The interface explains the pending operation. |
| No connection | Take the browser offline during a request. The current form is kept and a retry is offered. |
| Office unavailable | Set `down` to an explanatory sentence. Restore `down: false` and retry without recreating the form. |
| Reference not owned by this account | Track another account’s non-practice reference. The server returns a clear 404 without exposing its data. |

## Rules

| Rule | Default | Meaning |
| --- | --- | --- |
| `stage` | `{}` | Reference to `sent`, `reading`, `question`, `granted`, `refused` or `withdrawn`. |
| `ask` | `{}` | Reference to the current office question. An empty string clears a question; a different text is a new question. |
| `holiday` | `false` | Staff are away. Online saving, sending, answering and tracking remain available. |
| `reasons` | `{}` | Reference to a specific refusal explanation. A sensible fictional safety-inspection reason is used if none is supplied. |
| `notice` | `""` | A short office notice. With a holiday and no custom notice, a standard holiday explanation is supplied. |
| `minutes` | Frame default `43200` | Maximum sign-in duration. |
| `idle` | Frame default | Optional inactivity limit in minutes. |
| `slow` | Frame default | Additional server delay in milliseconds. |
| `down` | Frame default | `true` or a sentence makes requests unavailable. |
| `ahead` | Frame default | Server-clock offset in minutes. |

An explicit granted, refused or withdrawn stage takes precedence over an old question. Withdrawal is latched permanently when observed. For an active case, a new nonempty `ask` opens a question; an already answered text stays answered.

## Places and practice cases

| Place ID | Name | Ward | Capacity |
| --- | --- | --- | ---: |
| `peepal-square` | Peepal Square | Ward 1 | 120 |
| `lotus-court` | Lotus Courtyard | Ward 2 | 40 |
| `canal-room` | Canal Reading Room | Ward 3 | 24 |
| `banyan-lawn` | Banyan Lawn | Ward 4 | 80 |

The neighbourhood drawing is fictional and not to scale. The applicant’s home ward may differ from the venue’s ward.

Every new account receives three separate, clearly labelled practice cases. Their fixed plans and small, real PDF attachments are generated in code. The shared reference numbers identify the same practice scenario in each account; their replies and withdrawals belong only to that account.

| Reference | Default state | Practice scenario |
| --- | --- | --- |
| `NS-1041` | Reading | A reading circle at Canal Reading Room. |
| `NS-1042` | Question | A craft stall at Lotus Courtyard; the office asks how access will stay clear. |
| `NS-1043` | Refused | A garden-bench repair at Banyan Lawn; the space is reserved for a safety inspection. |

The feed deliberately moves these practice cases through further simulated review scenarios. Newly submitted applications remain separate, with unique references from `NS-2001` upwards.

## Validation and file decisions

`pages/schema.js` is the same module used in the browser and on the server. It exports `STEPS`, `PLACES`, `PURPOSES`, `blank()`, `normalise()`, `storageErrors()` and `validate(data, step)`, plus the file and row limits. `validate(data, 0)` validates every step. Steps 1–6 return only the hints relevant to that step.

- The form accepts real calendar dates without an unstated “today” restriction. Start and end times are on the same day, and the end must be later.
- Generic attendance is 1–120; the selected venue may impose a smaller capacity. Noise is an integer from 1–5.
- The name is 2–80 characters, event name 4–100, address 10–200 and description 20–2,000. A required sound plan is 10–600 characters. Email is at most 120 characters and must end in `.test`.
- A helper name and role are each 2–60 characters. There are one to six helper rows. The UI offers role choices; the server accepts a short textual role.
- Every attachment is checked against its actual decoded base64 length, declared size, MIME type, filename extension and PDF/image header. This is file-format identification, not a full document parser. All original accepted bytes are kept in the saved draft and submitted snapshot.
- The attachment is required: PDF, PNG or JPEG. The optional photo is PNG, JPEG or WebP. Each file is at most 180,000 bytes and together they are at most 300,000 bytes.
- Signatures contain up to 500 `{x, y, move}` points, with finite coordinates normalised to 0–1. A stroke begins with `move: false`; subsequent connected points use `true`. At least three points and a small nonzero extent are required.
- An incomplete draft does not require all semantic fields to be valid. Type, text-length, file-byte, helper-count and signature bounds are still checked before saving. Nothing is silently truncated to fit.
- Actual shared state contains only the next reference counter. Application snapshots, full file bytes, drafts and replies are kept in the authenticated person’s state. A representative direct check measured 22 bytes of shared JSON.
- Each account retains at most eight real submissions plus its three practice cases, one current draft, at most twelve answers per case, and sixty-four recent submission receipts. A ninth real submission is refused clearly; old snapshots are not silently discarded.

## Draft and submission decisions

Each server draft is `{revision, data, step, savedAt}`. The initial draft has revision 0, a blank form, step 1 and no save time. Step 7 denotes the summary. Every successful save increases the revision by one.

A save must name the current revision. A stale save returns HTTP 409 with `conflict: true` and the current `draft`. It does not replace the saved version. Keeping local work means explicitly resending that work against the newly observed revision; there is no force flag.

The conflict comparison shows the changed field values from both versions, so the choice can be made from the actual work. If a slow server save finishes after further local editing, those newer edits stay in the browser and remain marked as unsaved; the older response does not replace them.

Submission validates all six steps again. The submitted revision acts as an idempotency key. Retrying the same revision and canonical data returns the same application. Different data at an already submitted revision conflicts. Repeating an identical active application from a fresh current revision also reuses its reference. A withdrawn application may be replaced with a deliberately new submission.

Successful submission returns the application and the reset draft in the same response. The draft’s revision advances, its fields and files clear, and the submitted full snapshot remains in the application. No additional save is needed to clear it. Original submission revisions remain recorded on their applications, and the additional recent-receipt list handles repeated duplicate submissions.

If the person changes fields while final submission is in flight, the server keeps the exact sent snapshot as the submitted application. The newer local edits are preserved as a new local draft using the reset revision. A response does not pull the person away from a different page they have since opened.

On a cold reload with an expired sign-in, the browser restores the last account’s local draft before writing storage. Reauthentication can therefore resume the saved local fields and file selections instead of accidentally replacing them with a fresh blank form.

## Questions, decisions and messages

A reply includes the exact displayed `expectedQuestion` text. If the office changed the question before the reply arrived, HTTP 409 returns `questionChanged: true`, the updated application and a field hint. The person must review the current question before resending. A replay of an already received question-and-answer pair is acknowledged without attaching it to any new question.

The client preserves the typed reply when that changed-question response arrives. Answer and withdrawal responses are also tied to their originating route, so a late result cannot redraw another reference or form page that the person has opened meanwhile.

An accepted answer returns the case to reading. The same question text cannot reopen it; a different text can. Replies are 2–1,200 characters. The current office question, earlier questions, the person’s replies and the current decision appear together as messages.

Sent, reading and question-stage applications can be withdrawn. Granted or refused cases already have a decision and cannot be taken back through the person’s control. A withdrawal is final even if later feed rules request another stage.

All receipt, reply and withdrawal notifications go only to the frame’s existing made-up postbox. There is no real email, SMS, payment or public submission.

The default holiday explanation is displayed once in the office notice area. It explicitly says that online work remains accepted; holiday status never silently blocks or discards an application.

## API

| Call | Response or behavior |
| --- | --- |
| `GET /home` | `{draft, applications, holiday, notice, places, now}`. Anonymous visitors receive `draft: null` and no account cases. Application rows contain metadata only, not uploaded bytes. |
| `GET /draft` | The current authenticated `{draft, holiday, notice, now}`. |
| `POST /draft` with `{revision, data, step}` | Saves a bounded partial form or returns 409 with the current saved draft. |
| `POST /validate` with `{data, step}` | `{valid, errors, now}`. Step 0 validates all steps. |
| `POST /submit` with `{revision, data}` | `{application, reference, duplicate, draft, holiday, notice, now}`. |
| `GET /track?reference=NS-2001` | The full owned `{application, holiday, notice, now}`. |
| `POST /answer` with `{reference, expectedQuestion, words}` | The updated application, or a changed-question conflict. |
| `POST /withdraw` with `{reference}` | The terminal withdrawn application. Repeating it is harmless. |

A full application has `reference` (also aliased as `ref`), `practice`, the immutable submitted `data`, `stage`, `submittedAt`, `updatedAt`, `question`, `reason`, `messages`, `answers`, `canAnswer` and `canWithdraw`. Messages have `id`, `type`, `words` and `at`. The dashboard additionally exposes the activity name, purpose and event date.

Validation failures return HTTP 400 with both `fields` and `errors` maps. Helper hints use `helpers`, `helpers.0.name` or `helpers.0.role`, and likewise for other row indexes. Sign-in is required for server saving, submission, tracking, answering and withdrawal.

## First fourteen days

`feed.json` contains 47 changes across 29 December 2026–11 January 2027, inclusive, in India Standard Time. Each day has three or four changes. Weekday updates happen during plausible office hours. New Year’s Day, Sundays and Saturday afternoons have quieter holiday notices; online work stays available.

The three practice references receive questions, review stages, decisions and specific reasons. Later questions have different text, so a previously answered question stays answered. Short office-help notices cover helpers, access, signatures, file limits, draft conflicts and withdrawal. The feed never edits a person’s submitted fields or file bytes.

## Validation

Run `node try.mjs nagarseva` from the repository root. The site test uses a real browser for all six steps, missing-field hints, conditional fields, files, camera input, signature, summary, conflicts across two account sessions, tracking, replies and terminal withdrawal. Each state is captured at 390 and 820 pixels for visual inspection before hand-in.

Direct backend checks additionally cover actual file-byte invariants, stale draft revisions, same-submission replay, changed-question races, terminal withdrawal, anonymous-account isolation, holiday submission and the bounded account limit.

### Final browser and visual verification

The final `node try.mjs nagarseva` run passed **210 of 210 checks**. It produced **100 JPEG screenshots covering 50 named states**, each at exactly **390 and 820 CSS pixels**. Every state pair was visually inspected, including the final changed-state captures.

The run verifies every form control, per-field hints, matching times and venue capacity, actual PDF and camera-image bytes, a real touch-drawn signature, both explicit cross-device conflict choices, and the complete submission and office-message journey. It also checks preservation of newer edits during a slow draft save and a slow final submission, expiry during a cold reload, leaving an initial slow load before draft restoration, changed office questions while a reply is in flight, holiday submissions, and a failed hash-route request followed by successful retry.

The tested runtime page assets match the delivered source. All illustrations are local and original, the fourteen-day feed has 47 changes, and the complete delivered folder stays below the 6,000,000-byte limit.
