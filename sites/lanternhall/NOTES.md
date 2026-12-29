# Lantern Hall

Lantern Hall is a made-up cinema for browser testing. Open its home page to play a featured short, or use an address below after the site folder. The film and sound programmes have separate running orders.

## State and how to get there

The numbers match the pairs of phone and tablet pictures produced by `test.mjs`. A clean browser, the default rules and the main player give the starting conditions unless stated otherwise.

| State | How to get there |
|---|---|
| 01 · Not started, muted | Open `#film/orbit-study` in a new tab. Check the poster, play button, muted symbol and 0:00 position. |
| 02 · Waiting for data | Set `slow` to 2000 after the list opens. Press Play and look for the spinner and text. Clear the delay. |
| 03 · Playing | Let the first file finish loading. Both the elapsed time and the clock inside the picture move. |
| 04 · Paused | Press Pause or tap the centre of the moving picture. |
| 05 · Speed and sound | Tap the speaker and choose 1.5× from the speed menu. |
| 06 · English and chapters | Select English under Subtitles and choose In motion at 0:05. |
| 07 · Hindi | Select हिन्दी and choose Return at 0:11. The opening button seeks to 0:00. |
| 08 · Full screen | Use the four-corner button at the right of the player. Press it again to leave. |
| 09 · Picture in picture | After loading a film, use the small rectangle beside Full screen. Press it again to return. |
| 10 · Next film in eight seconds | Leave Play next on and let Orbit Study finish. The countdown names Paper Boats. |
| 11 · Automatic advance | Wait eight seconds. Paper Boats opens and plays. |
| 12 · Countdown cancelled | Finish Paper Boats and choose Cancel countdown before the timer reaches zero. Replay starts this film again. |
| 13 · Manual advance | Turn Play next off, then reach the end. Choose Replay or Play next yourself. |
| 14 · Filtered programme | Tap the magnifier and enter `pen` to find Pendulum Room. |
| 15 · Nothing found | Enter `lanternfish`. Clear search restores all six titles. |
| 16 · Frame playing | On Paper Boats choose Frame player or visit `#frame/paper-boats`. Press Play inside the frame and enable English. |
| 17 · Frame paused | Pause in the frame and choose In motion. |
| 18 · Frame advance | Press Next in the frame. Pendulum Room starts inside the next frame. Main player returns to the page player. |
| 19 · Clockwork | Open Sound or `#sound/clock`, start playback and turn the sound on. |
| 20 · Paper Flutter | Choose Next from Clockwork or play `#sound/paper`. |
| 21 · End of sound programme | Let Paper Flutter finish. The programme ends with Replay. |
| 22 · Unavailable | Set `gone` to `["paper-boats"]`, then open `#film/paper-boats`. Next film skips this title. A withdrawal during playback also stops the film. |
| 23 · Preview | Clear `gone` and set `locked` to `["orbit-study"]`. As a guest open Orbit Study. A note explains the limit. |
| 24 · Preview ended | Play for five seconds, or try seeking beyond 0:05. The film pauses at 0:05 with a sign-in button. |
| 25 · Sign in | Press Sign in to continue. Enter a made-up name such as `lantern guest`. |
| 26 · Postbox | Choose Send code. Open the postbox link to find the six digits. |
| 27 · Incorrect code | Enter `000000` to show the remaining attempts. Then enter the correct code. |
| 28 · Unlocked | Submit a correct code from the preview. Playback continues from five seconds. |
| 29 · Saved twelve seconds | While signed in, pause, choose Return and move the seek bar one second forward to 0:12. A gold line on the poster marks progress. |
| 30 · Go on at 0:12 | In a second browser profile sign in with the same name, then open the same film. The saved place comes from the account. |
| 31 · Other device playing | Press Go on at 0:12. Start over would play from zero. Completing the film clears its saved place. |
| 32 · Session ended | While signed in, pause, type `orbit` into search and let `idle` expire. Press Play, clear the short timeout and sign in again. The title, position and typed search stay in place. |
| 33 · Account | Tap your name in the header. |
| 34 · Signed out | Choose Sign out. The page reopens as a guest and gives a way back through Sign in. |
| 35 · No connection during playback | With a film open, disconnect before pressing Play. Reconnect and choose Try again. |
| 36 · Programme unavailable | Set `down` to a short maintenance message, then open Sound. Restore service and choose Try again. |
| 37 · Unknown title | Visit `#film/missing`. Use Browse films to get back. |
| 38 · Loading the programme | Set `slow` to 1800, then open Downloads. Clear it once the page loads. |
| 39 · Downloads | Choose Downloads or visit `#downloads`. The five links identify the file type and size or contents. |
| 40 · Small download | Choose Orbit Study poster or visit `#file/poster`. Save the 10,388-byte JPEG. |
| 41 · 5 MB print | Choose Six-film print or visit `#file/sheet` for the full bitmap. |
| 42 · Hindi filename | Choose Paper Boats · Hindi or visit `#file/hindi`. Save `कागज़-की-नावें.vtt`. |
| 43 · ZIP | Choose Subtitles and chapters or visit `#file/tracks`. Extract 18 original WebVTT files. |
| 44 · Link expired | Choose Opening night poster or visit `#file/archive`. The server responds with 410 and the reason. |
| 45 · Download offline | Disconnect after the downloads page opens. Request a poster, reconnect and choose Try again. |
| 46 · Missing file | Visit `#file/none`. The alert explains how to choose another download. |
| 47–50 · Remaining films | Play `#film/pendulum-room`, `#film/passing-windows`, `#film/colour-walk` and `#film/night-signals`. The first two films appear in earlier views. |
| 51 · End of film programme | Finish Night Signals. The last title has no next button available. |

## Rules and schedule

| Rule | Default | Effect |
|---|---|---|
| `gone` | `[]` | Film IDs unavailable to everyone. They stay visible in the list and transport buttons skip them. |
| `locked` | `[]` | Film IDs with a five-second guest preview. Signed-in viewers get the full sixteen seconds. Withdrawal takes priority. |
| `featured` | `"orbit-study"` | First title at home and `#films`. If withdrawn, the first available title takes its place. Direct addresses still open their own title. |
| `expired` | `[]` | IDs of extra downloads whose links should return 410. The opening-night link also has its own end time, 28 December 2026 at 22:00 IST. |
| `slow` | No delay | Shared server delay in milliseconds. The player waits on actual requests. |
| `minutes`, `idle`, `down`, `ahead` | Shared framework defaults | Session life, idle time in minutes, outage or message, and the server clock adjustment in minutes. |

The film IDs in order are `orbit-study`, `paper-boats`, `pendulum-room`, `passing-windows`, `colour-walk` and `night-signals`. Sound IDs are `clock` and `paper`. File IDs are `poster`, `sheet`, `hindi`, `tracks` and `archive`.

`feed.json` contains 56 changes from 29 December 2026 to 11 January 2027 inclusive, all in IST. Each day has three to five changes. It rotates features, opens and closes preview windows, withdraws copies for short checks, changes poster or subtitle availability and slows two busy screenings. Each entry changes only its named rules. A null value restores the default. The final show returns to the regular programme.

## Decisions and limits

- Fixed titles and running order live in `pages/catalogue.js`. The only per-person site data is a playback time in integer milliseconds with the server timestamp for each unfinished item. Shared state starts and stays empty. The framework uses local sign-in storage. The tab remembers sound, rate, subtitle language and automatic advance. A fresh profile starts muted.
- The playback bar moves by one second. Playback uses the actual media clock. Pausing, seeking, hiding the page and roughly two-second playback intervals update the signed-in position. Completion clears it. A saved position of at least a second produces a resume offer. A network failure on save leaves a retry control.
- Opening a title and periodic playback checks use the server. Guest limits apply to playback and seeking in both players. The media is deliberately local and publicly packaged for testing. The preview is a player access rule, with no DRM. Dynamic changes are applied on the next request. The search filters the visible programme while transport and automatic advance follow the complete running order.
- The second player uses a same-origin iframe and exchanges current title, height, authentication and progress updates with the host. Fullscreen and picture in picture use browser APIs when available. A denied request falls back to an expanded player or an in-page smaller player. Chromium supports both native requests here. A page screenshot records the in-page PiP indicator. The separate operating-system window is outside that screenshot. Browser autoplay policies may mute automatic playback.
- Each short loads as a local Blob after the server grants playback, with WebM preferred and MP4 available as a second encoding. Local playback and seeking work without a byte-range server. The shared project preview in `preview.mjs` supplies `video/mp4`, `video/webm`, `audio/mpeg` and `text/vtt`. A static host needs its usual media and WebVTT MIME mappings. The project build supplies `town.js`, account services and postbox links.
- Each download first checks link availability. The JPEG and Hindi WebVTT keep their original bytes. A canvas composes the six posters on demand into a 1,534 × 1,086 uncompressed 24-bit BMP. A 56-byte header and pixel offset plus 1,086 aligned rows of 4,604 bytes give exactly 5,000,000 bytes. The ZIP is built on demand with stored entries, CRC-32 values and a central directory. Neither generated file ships as a second asset.
- The two original non-musical sounds were generated for this project with Sound on 29 December 2026. They are a quiet mechanical clock and paper flutter with taps. The supplied 16-second mono MP3s are 24 kHz, 64 kb/s, with 12 dB gain for the clock and 17 dB for the paper. MP3 encoder padding can show 16.056 seconds. The gain-adjusted recordings remain below clipping.
- The project’s original film renderer made six 480 × 270 moving-shape studies at 12 frames per second. Each uses a visible elapsed-time clock and one of those two sound recordings. Each includes MP4 and WebM, a JPEG poster taken four seconds into the work, English and Hindi WebVTT, and chapter cues at 0, 5 and 11 seconds. The posters' pictured clocks explain why the starting poster can show 00:04.0 while the playback bar is still at zero.
- The prepared film folder and both supplied MP3s were copied unchanged. The project’s visual review sampled the first frame and 4, 8 and 12 seconds of each film. Preparation also checked the audio streams and levels. This runtime did not provide audible input for a listening review. The player tests check actual playback, duration, mute state, track cues and controls. The lantern mark, controls and sound covers are local SVG drawings.

## Verification

Run `node try.mjs lanternhall` from the repository root with Playwright and Chromium ready. It uses isolated browser profiles, changes server rules, checks media events and downloaded bytes, then writes 51 pairs of JPEGs and a manifest to `screenshots/`. The two widths are 390 and 820 CSS pixels. Additional layout checks use 360 and 480. Set `LANTERN_TRACE=1` to show the route reached, or `LANTERN_VERIFY=1` to keep the generated BMP and ZIP under `screenshots/` for independent verification. Screenshots and generated downloads are excluded from the site archive.
