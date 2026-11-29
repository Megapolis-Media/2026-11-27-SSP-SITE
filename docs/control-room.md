# SSP control room — 2026-11-29

## Entry points and operation

- `/admin/`: owner/admin control room; page editor, radio, game copy/content, chat, statistics, Metrika, role management.
- `/editor/`: dedicated moderation entry point. An editor role can only change chat availability/premoderation, moderate and reply.
- `/stats/`: dedicated analytics entry point. An analyst can only read and export statistics/rankings.
- Owner is the existing `megapolismedia@gmail.com` trusted Sites identity. No shared passwords, client-side authority, or unsigned identity headers from external sources are introduced. Sites dispatch authenticates headers. LOCAL_PREVIEW is an explicit development-only environment capability.
- Role assignments do not change the owner-private Sites audience; the owner must independently share site access before another account can sign in.
- Explicit Save publishes a config patch. Revision conflicts return 409. An unsaved browser draft can be restored or discarded. Empty content strings are preserved.
- Page preview uses same-origin/source postMessage and verifies owner/admin via `/api/me`; no preview analytics or chat submissions.
- Radio stream is prefilled with `https://m31m128.hostingradio.ru:8074/m31m128.mp3`. Broadcasting on the site is initially off. The control room does not start the upstream radio encoder/server. Browser audio requires a user gesture.
- `animationsEnabled=false` replaces the decorative 3D/video page with still images. `lightMode=true` additionally uses the software game view. Gameplay motion remains functional. Disabling heavy modes after assets were already downloaded cannot undo bytes already transferred; new page loads avoid those assets.

## Data and permissions

Schema migration `0001_control_room` appends columns/tables and preserves existing published messages. No runtime CREATE/ALTER or data seeding is used. Development migration tracking is separate and ignored in git.

Public chat exposes only published/public messages (latest 100). Pending/hidden messages are in the editor queue. Photos follow message visibility and author/staff authorization. Hide is reversible; permanent deletion has an explicit confirmation and removes the photo. Replies target stored visitor identity, never just a display name; they can be public or recipient-only. Recipient notifications are isolated server-side.

Visitor identity is a SHA-256 digest of the trusted account ID or an HttpOnly, SameSite cookie identifier. Raw IP/email is not in the analytics dataset. Staff audit records contain authorized administrator emails and are not public. Visits rotate after inactivity or a Moscow date boundary. No historical visits are manufactured.

Radio records only `playing` intervals; waiting/pause/end/error stop a session. Cumulative duration is constrained by server elapsed time, stale heartbeat intervals are capped. Counts are first-party estimates, not a substitute for streaming-server audience measurement. Background/network loss and blockers can cause missing events.

Rounds receive server seeds/IDs. The game uses 60 Hz deterministic simulation and records accepted direction/ability inputs. The server replays completed rounds, rejects forged scores/status/timing, binds rounds to their visitor, and makes completion idempotent. Only verified completions enter the ranking. This prevents arbitrary score submission; it is not a guarantee against sophisticated bots that produce valid play. Abandoned/unreported rounds do not enter the ranking.

Stats use Moscow period boundaries and start timestamps. Exported full rankings paginate in 500-row pages at a fixed completion cutoff. Dashboard top-20 and presentation top-10 are labelled. XLSX includes summary, daily data, full ranking, devices and definitions. CSV guards spreadsheet-formula prefixes; Excel uses string cells. PPTX contains six slides and native chart data. Print/PDF uses browser print. Exports are generated only in staff browsers and are not saved into public assets.

Metrika is disabled until a numeric counter is provided. Goals: `radio_start`, `game_start`, `game_finish`, `game_win`, `chat_send`, `quiz_complete`. Game iframe goals are source/origin checked and forwarded to the parent counter. Admin and preview do not load the counter. Chat and player-name surfaces use `ym-hide-content`; message/name payloads are never attached to goals. Metrika's own reports remain in its official dashboard; no OAuth reporting integration or fake imported history is claimed.

Primary integration docs: https://yandex.ru/support/metrica/ru/code/counter-initialize.html ; https://yandex.ru/support/metrica/ru/webvisor/settings ; https://github.com/exceljs/exceljs ; https://gitbrent.github.io/PptxGenJS/docs/usage-saving/ .

## Verification

- Existing API/static asset/3D/camera/icon/game tests retained.
- New tests: 74 role/config/moderation/private reply/analytics/replay assertions; real XLSX round-trip and PPTX ZIP/chart validation; playback telemetry deduplication, buffering and preview exclusion.
- Browser: live text selection focuses its editor field; draft updates preview; settings save; premode message remains out of public feed; approval publishes; recipient-only reply creates notification; actual local game completes and verifies into ranking; XLSX and PPTX download via UI.
- Responsive QA: 390×844 iframe (375 CSS px with scrollbar), editor/stats no horizontal document overflow. Managed browser has no GPU/WebGL context; existing numerical 3D/camera/asset tests cover that path, browser plays software fallback.
- Upstream stream check received HTTP 503; browser test did not reach playback. Stream health is not claimed. URL/configuration remain ready for the owner to test/enable when upstream responds.
- All QA records exist only in ignored `.local` SQLite, never production. No role grants, test replies or sample scores were written to production.
