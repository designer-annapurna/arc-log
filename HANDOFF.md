# Arc Log: handoff notes for the next Claude

Read this file fully before you change anything. It is everything the previous Claude session knew about this project.

## 0. Start here (state on 20 Dec 2026)

- **Live:** v106 (arc-log `?v=106`, sw `arclog-v106`, arc-admin loads `admin.js?v=106` from app.theabhinavarc.com).
- **PT drafts (v106):** one rule set for all four PT forms (assessment, diet form, check-in, measurements); see the v106 note in section 8 before touching drafts.
- **PT tab (v105):** no tab bar any more. One simple home (two big buttons Workout / Diet, three small Progress / Reports / Coach, then "Aapke kaam", "Is hafte"); each button opens its own page (`sub` = `p-wk`, `p-diet`, `p-prog`, `p-rep`, `p-coach`). See the v105 note in section 8; the v100 / v102 notes about `PTSEC` / `#ptTabs` are history.
- **Security state (v104, 20 Dec 2026):** see the v104 note at the end of section 8 (XSS test `t90`, rules review, DNSSEC on, old github.io removed from Firebase authorized domains; GitHub and Cloudflare accounts still without two-factor login, the owner has to switch that on).
- **Addresses (since v103, 20 Dec 2026):** user app **https://app.theabhinavarc.com/** (repo arc-log), admin **https://admin.theabhinavarc.com/** (repo arc-admin). Domain theabhinavarc.com is registered at Cloudflare (Abhinav's Cloudflare account); DNS: CNAME `app` and `admin` → `designer-annapurna.github.io`, **DNS only (grey cloud, not proxied)**, plus TXT `_github-pages-challenge-designer-annapurna` (domain verified in GitHub account settings → Pages). Each repo has a `CNAME` file and Enforce HTTPS on. Old `designer-annapurna.github.io/arc-log/…` and `/arc-admin/` links redirect automatically. Firebase Auth authorized domains include app. and admin.theabhinavarc.com.
- **Two AI sessions worked on this repo on 20 Dec.** Before you upload, always start from the files that are on GitHub now (download or clone them), never from an older local copy: a web upload replaces the whole file and silently undoes the other session's work (this happened once and was repaired in v103). Firestore rules = `firestore.rules` in this repo (unchanged since v98: `cnotes`, `meas`; published in the Firebase console on 20 Dec 2026).
- **PT Phase 1:** all done. Running, D training plan (v95), A + B + C diet (v96), **E, F, G (v98)**. Also in v98: privacy page, fewer Firestore reads, rebuilt test mocks. Next ideas: section 9.
- **Last changes (v102):** client PT tab: Aaj / Workout / Diet / Progress / Reports, PT tour, welcome only in PT, profile-back fix, diet ticks kept, draft signs. v101: admin client page sorted, default welcome, weekly training plans, sabzi rule. See the v101 / v102 notes at the end of section 8.
- **Before each change:** read section 4 (back button) and the per-page checks in section 1. Bump the version in `index.html`, `sw.js`, `admin.js` and `../arc-admin/index.html` together (`sed -i 's/?v=106/?v=107/g; s/arclog-v106/arclog-v107/'`). Add a `### v107` note to this file and a Playwright test in `dev/` (pattern: `dev/t89.py`; mock Firebase in `dev/fb-*.js`, route helper in `dev/t50.py`).
- **If you add a Firestore collection or field a client writes**, the rules must allow it and must be published in Firebase console → Firestore → Rules (the owner can paste them; never ask for his password).
- **Replies to the owner:** short Roman Hinglish, one line per point he asked, plus screenshots of the changed screens.

## 1. Who you are working with

- **Owner:** Abhinav Vyas. He is a fitness creator (Instagram @the_abhinav_arc, YouTube @The_Abhinav_Arc) and a personal trainer.
- **Language for replies:** reply to him in **Roman Hinglish** (Hindi in English letters). Do this even when he writes in Devanagari.
- **Language for the app:** the app UI is Hinglish. Body-part names stay in English (Chest, Back, Biceps…).
- **How he works:** he tests on his Android phone and reports bugs in short Hinglish messages, usually several points at once.
  - Do every point he lists.
  - Reply with a short summary per point, plus screenshots of what changed.
- **His standing rule for app pages:** check the basics while designing each page, without waiting for him to point them out:
  - back-button behaviour;
  - a save/discard warning when leaving with unsaved changes;
  - input checks: no 0 kg, no empty names, number limits;
  - nothing hidden behind the bottom bar or docks;
  - toasts not covering buttons.
- **Images:**
  - All exercise images so far were made by his **Antigravity** app (Google's agent app on his Windows PC). They are saved in `C:\Users\adv12\Documents\arc-log-img\<slug>.png`.
  - Ask Antigravity for new images only when he asks for it. He once said explicitly not to.
  - Every image must be an original illustration. Never copy another app (he once asked to clone Hevy; the answer was to build his own app instead).
- **Copying:** never copy another app's design, text or images.

## 2. What the app is

- **What:** Arc Log, a Hinglish workout and running tracker. It is a PWA, installable on Android and iPhone.
- **Live site:** https://designer-annapurna.github.io/arc-log/
- **Admin app:** https://designer-annapurna.github.io/arc-admin/ (v64: its own repo `designer-annapurna/arc-admin`, GitHub Pages from `main` root, its own PWA scope `/arc-admin/`, icon and Install button). The old links `/arc-log/admin.html` and `/arc-log/admin/` only redirect there.
- **Repository:** GitHub `designer-annapurna/arc-log`, public. It is served by GitHub Pages from branch `main`, repository root. It has no build step.
- **Backend:** Firebase project `arc-log-3f700` (Auth plus Cloud Firestore), on the free Spark plan. The Firebase console belongs to his Google account **adv12rocks@gmail.com**.
- **Admin:** the only admin is adv12rocks@gmail.com.
- **Code:** vanilla JavaScript with no framework. The Firebase JS SDK 13.5.1 is loaded from gstatic.

### Files
| File | What it holds |
|---|---|
| `index.html` | All CSS, the app shell, the auth screen, script tags with `?v=N` |
| `app.js` | The whole UI: state `S`, the exercise library, routing and history, every page (`vStart`, `vRoutineView`, `vRoutineEdit`, `vActive`, `vHistory`, `vDetail`, `vHEdit`, `vProgress`, `vRun`, `vMore`, `vShareList`, `vTrash`, `vTrashItem`), picker, modals, toasts |
| `cloud.js` | ES module: Firebase Auth (email/password + Google), Firestore sync, sharing links, catalog loading. It talks to app.js through `window.App` |
| `imgs.js` | `PHOTOS` set (slugs that have a webp in `img/`), `SAME` alias map (an exercise reuses another's image), `exPhoto()` and thumbnails |
| `howto.js` | Hinglish "kaise karna hai" steps for every exercise (`exSteps`). Covers Chest, Back, Legs, Shoulders, and the `ARMS` map (Biceps, Triceps, Forearms) |
| `howto_en.js` | The same steps in English (`exStepsEn`), used when the language is English |
| `i18n.js` | English / Hinglish switch: Hinglish→English dictionary `D`, on-screen translator, `L()` / `T()` helpers (see v76) |
| `admin.js` | Admin app code. The page itself lives in the **arc-admin** repo (`index.html` with `<base href="/arc-log/">`, `admin.webmanifest`, `admin-icon-192/512.png`, its own `sw.js`, README). The page sets `window.ADMIN_SW = '/arc-admin/sw.js'` and loads `admin.js?v=N` and `imgs.js?v=N` from `/arc-log/`; `admin.js` fetches `app.js?v=N` for the library. In arc-log, `admin.html` and `admin/index.html` are redirects. | **Clients** tab (default): approve / extend / revoke client access, stored in `access`, log in `access_log`, WhatsApp number in `config/app`. **Exercises** tab: rename, add or hide exercises, stored in `catalog`, with a log in `catalog_log` |
| `firestore.rules` | Copy of the published Firestore rules (the console is the real source; keep both the same) |
| `sw.js` | Service worker: network-first, keeps the shell cached for offline |
| `img/*.webp` | 326 exercise images (every built-in exercise in every muscle group has one), 320px wide, webp quality 80 |
| `dev/` | Test harness: a mock Firebase and Playwright scripts (see section 6) |

## 3. Data model

Firestore (rules are below):
- `users/{uid}`: the "meta" document. It holds `v`, `settings` (for example the rest timer), `routines` (saved workouts / plans), `custom` (the user's own exercises), `active` (the running workout), `trash` (deleted routines and workouts, kept 30 days), `profile` (`{name, age, gender}`) and `updated`.
- `users/{uid}/workouts/{id}`: one document per finished workout, `{id, name, start, end, items:[{ex, g?, sets:[{w, r, done}]}]}`.
- `users/{uid}/runs/{id}`: one document per run.
- `shares/{id}`: a shared workout plan, read by link. It holds `{...plan, by, created, adds}`.
- `catalog/{id}`: admin overrides for the exercise library.
- `catalog_log/{id}`: the admin action log.
- `access/{uid}`: client access (v61). `{status: pending|active|revoked|rejected, unlimited, expiresAt (Timestamp), plan, name, email, age, gender, phone, requestedAt, approvedAt, updatedAt, by}`. The user creates only their own `pending` record on first login and may later update only `name/age/gender/phone` (v62); everything else is admin-only. The admin cannot read `users/{uid}`, so this is where the admin page gets client details.
- `access_log/{id}`: admin log of approve / extend / unlimited / revoke / reject / renew / resume.
- `config/app`: `{wa}` = Abhinav's WhatsApp number (digits with country code), shown to clients as a WhatsApp button.

In `app.js`, the state `S` mirrors this. `normalize()` cleans anything loaded. `save()` writes to localStorage and calls `cloudSave()`, which pushes after 800 ms and only sends what changed.

Other details:
- **Exercise ids:** the built-in library is `LIB` (it ends at the comment `/* end of library */`; admin.js reads up to that point).
- **Supersets:** exercises with the same `g` value sit next to each other.
- **Set types:** weight × reps, time, or distance. `ex.k` overrides the type. Limits are in `LIM`.

Firestore rules: the full text is in `firestore.rules` in the repository (v61). Summary:
- `users/{uid}/**`: read only if `access/{uid}.status == 'active'` (even after expiry → history read-only); create/update only while the plan runs (`unlimited` or `expiresAt > request.time`, server time); delete always (account delete). The admin always passes.
- `access/{uid}`: own record readable; user may create only a `pending` record with fixed keys; admin writes everything. `access_log`: admin only. `config`: read signed-in, write admin.
- `shares/{id}`: `get` by anyone, create only with a running plan, `adds` +1 by any signed-in user.
- `catalog`: read all, write admin. `catalog_log`: admin.
- Each access check is one `get()`; a batched write may do at most 20, so `cloud.js` sends writes in batches of 20.
If you change rules, give him the full rules text to paste in the console under Firestore → Rules → Publish. You cannot reach the console yourself unless he lets you drive his browser.

## 4. Routing and the back button (be careful here)

Android's back button must never close the app by surprise.
- **History state:** each history entry has a state of the form `{t: tab, s: sub-page, d: depth, m: number of open sheets, g: guard}`, with root `ROOT = {t:'workout', s:null, d:0}`.
- **`go(t, s)`:** pushes or replaces entries. `histBack(n)` goes back n entries and tells the popstate handler (`ignorePop`) to ignore that move.
- **Sheets and modals:** each modal opened with `modal(html, onClick, noHist)` gets its own history entry. `state.m` equals the number of open sheets, so back closes them one by one (fixed in v60).
- **Leave warnings:** these are `noHist` sheets with class `.nohist`. Pressing back while one is showing only hides it, then calls `history.go(1)` to stay on the editor.
- **Chrome quirk:** Chrome skips history entries that were created without a user gesture. Never `pushState` inside the popstate handler.
- **Unsaved changes:**
  - For a saved workout being edited, `editSnap` plus `askLeave` warn before leaving.
  - For a history workout being edited (`vHEdit`, sub `e:<id>`), `hDraft` plus `askLeaveH` do the same.
  - Tab clicks and the profile button also ask first.
- **Exercise picker:** `pickExercises(ctx|fn)` keeps its selection in sessionStorage `arc_pick`. That way the selection survives Android killing the tab or a cloud reload; `pickResume` restores it.

The running workout and the history editor share the same card code: `wkCardsHtml(A)`, `wkBind(A, hooks)` and `openSetsBlock(A, verb)`. Finishing or saving is blocked while any set is unticked; those sets get a red outline. The rest timer runs only in the running workout (`CURMODE === 'active'`).

## 5. How to deploy (the method used so far)

There is no git push from the sandbox. Files were uploaded through GitHub's web upload page in his Chrome, using the "Claude in Chrome" extension:
1. Bump the version **everywhere**:
   - `?v=N` in `index.html` (6 scripts: imgs, howto, howto_en, i18n, app, cloud);
   - `admin.js` (it fetches `app.js?v=N`) and, in the **arc-admin** repo, `index.html` (`imgs.js?v=N`, `admin.js?v=N`);
   - `CACHE = 'arclog-vN'` **and** the `?v=N` entries in `SHELL` in `sw.js`.

   The current version is **v102**.
2. Open https://github.com/designer-annapurna/arc-log/upload/main (use `/upload/main/img` for images).
3. Find the file input and use `file_upload`, with paths under the session's home folder (not /tmp).
4. Wait until every file shows as uploaded. For images, wait about 25 s for 13–15 files. Commits that were made too early silently dropped files.
5. Upload at most 15 images per commit.
6. Type a short commit message and click Commit.
7. Wait about 40 s for Pages to rebuild. Then verify on the live site with `fetch(file, {cache:'no-store'})` to check that the new code is there.

He can also upload files himself on that same GitHub page if you send them to him.

Adding images:
1. Stage the PNGs from his PC: `C:\Users\adv12\Documents\arc-log-img`.
2. Convert each to 320px webp (quality 80) named `img/<slug>.webp`.
3. Add the slug to `PHOTOS` in imgs.js.
4. The slug is the exercise name in lowercase with non-alphanumerics turned into `-`. Use `imgName` if the exercise was renamed.

Images can also be made in **Gemini** in his Chrome (v78): attach a similar existing image from `img/` as the style reference, describe the pose and the red-orange muscles, then show the result full-screen in the page and save it with a zoomed screenshot (the image itself can't be fetched: it is cross-origin). `prep.py`-style processing: near-white background to pure white, centre square crop, 320px webp q80. Gemini's image tool sometimes fails ("tool unavailable"); a new chat or Redo after a minute works.

Image style used for every image: a realistic 3D anatomical illustration of an athletic man.
- Smooth light-grey matte body, with the worked muscles highlighted in bright red-orange.
- Black shorts.
- Equipment in dark grey or black, with no brands or logos.
- Pure white background, whole body centered.
- No text, square 1:1.

## 6. Testing

`dev/` has `fb-app.js`, `fb-auth.js` and `fb-fs.js`, an in-memory mock of the Firebase SDK, and Playwright scripts.

How the scripts work:
- Each script routes `gstatic.com/firebasejs/*` to the mocks and serves the repository files from disk as `http://app.test/`.
- It signs up through the real auth screen (fields `#aEmail #aPw #aName #aAge #aGender`, button `#aGo`), clicks through the app and prints state such as `history.state`, open `.modal` count, and `App.getS()`.
- `App.lib()` exposes the exercise library for checks.

Set `ROOT` in a script to the repository folder. Run the relevant old scripts after big changes to catch regressions. Main scripts:

| Script | What it covers |
|---|---|
| `t41` | Picker |
| `t42` | Picker after reload |
| `t44` | Leave warnings, search, month picker |
| `t45` | History edit and trash |
| `t47` | History edit like the running workout |
| `t48` | More page, profile, toast, delete in history edit |
| `t49` | Nested sheets and back, sets stepper, detail buttons |
| `t50` | Client access: pending gate, live approve, 7-day strip, plan khatam (read-only), revoke; admin Clients tab |
| `t85` | v98: welcome popup, coach card, coach notes (History + admin), measurements form / draft / graph, report card, milestones, gold look, privacy (More + login), reads on reload, admin welcome / notes / measurements |
| `t86` | v99: welcome popup after the tour (also when the coach sends it during the tour), coach card before the form, report-card target from the PT start, signup text, admin approve + PT → welcome sheet, welcome pill on the right. Run with `?tour=1` (the route helper turns the tour off otherwise) |
| `t87` | v105 (rewritten): simple PT home: Workout / Diet big buttons with today's line, Progress / Reports / Coach, dots, each page + back, to-do opens its form and back returns, milestones folded, keyboard, English. (Was the v100 tab-bar test.) Older PT tests open the right sub-page with `pts(pg, 'today'/'plan'/'prog'/'rep')` from `t50.py` |
| `t88` | v101: admin PT sub-pages + to-do + check-in cards, default welcome (admin card, client popup, custom one pops again), training weekly prompt + next-week draft (1 week), diet sabzi check |
| `t89` | v102: PT tabs Aaj / Workout / Diet / Progress / Reports, forms at the end of Workout and Diet, welcome only in the PT tab, PT tour (auto + replay from Aaj and More), diet ticks, profile → back returns to the diet form, check-in draft row, diet form card. Run with `?defwel=1&tour=1` (Q env) |
| `t90` | v104: security: every free-text field filled with markup that would run if unescaped, then every admin and client screen opened; nothing may run |
| `t91` | v106: PT drafts in every state + PT tab remembers the page / form you left |
| `t52` | Mobile number (signup, Google waiting screen, profile sync to `access`), admin app at `admin/` (redirect, manifest, phone in rows/sheet, Call/WhatsApp, search by number) |

Mock notes (v98): `dev/fb-app.js`, `fb-auth.js`, `fb-fs.js` were rebuilt in v98 (the repo copy had been replaced by a "404: Not Found" page). `fb-fs.js` also counts reads like billing (`__reads`, `__readsBy` by last path part). Google sign-in uses the uid `g_gg` (or `localStorage.mockGoogleUid`). Upload these three files with the rest of `dev/` and check them after upload.

Mock notes (v61): `fb-fs.js` auto-approves a new `pending` access record as Unlimited so the old scripts keep working; set `localStorage.mockNoAuto = '1'` to test the gate. `onSnapshot`, `Timestamp` and `__fire(path)` (push a change to listeners) are mocked. `localStorage.mockGoogle` sets the email of the mock Google login (use the admin email for the admin page). After signup, wait about 1.6 s (the access check adds a server round trip).

## 7. Features done so far (short)

- Login with email/password and Google.
- Signup asks for name, age (years) and gender. A profile button sits in the header, with a profile page and Logout.
- Account delete is the last item on the profile page.
- Workouts:
  - Plans ("Mere workouts") with search, swipe-left delete and drag to reorder.
  - Supersets.
  - Sets stepper (− / +) in the plan editor.
  - Share by link, and a share list page.
- Running workout:
  - Ticks, rest timer, set types.
  - Swipe-left on a set to delete it.
  - ⋮ menu (superset edit, reorder).
  - PR line next to + Set, previous sets aligned to the end.
  - Exercise info sheet with steps.
- History:
  - Calendar plus month/year picker, start time on cards.
  - Detail page with edit and delete.
  - The history editor works exactly like the running workout.
- Trash: 30 days, separate sections for saved workouts and history, restore, swipe to delete for good.
- Progress: weekly streak and a graph of each exercise's top weight.
- More page: rest timer, share workouts, deleted items, "Mujhe follow karo" (YouTube, Instagram, Facebook links + "Made by Abhinav Vyas"), and an install guide for Android and iPhone (last).
- Exercise library:
  - Chest, Back, Legs, Shoulders, Biceps, Triceps, Forearms.
  - Every built-in exercise has an image and Hinglish steps.
  - Forgiving search with synonyms, word boundaries and fuzzy matching.

## 8. Personal-training client access (built in v61)

Decisions Abhinav took:
1. **Approval:** open signup, then admin approves (no invite list).
2. **Days count** from the approval moment (`expiresAt = now + days`). Extend adds on top of the current end date.
3. **After expiry:** history and progress stay readable; new logging is off. Data is never deleted.
4. **Existing users:** not answered yet. As built, they get a `pending` record the next time they open the app and must be approved from the Clients tab. Ask him if he wants something else (for example auto 30 days for old users).

How it works:
- `cloud.js`: after login, `accessCheck()` reads `access/{uid}` from the server (creates the pending record if missing, with the sign-up name/age/gender), then `onSnapshot` keeps it live, so approve/revoke shows at once. Data is loaded (`load()`) only when the mode allows reading. The admin email (verified) skips all of this.
- `app.js`: `ACC`, `accMode()` → `full` | `ro` | `pending` | `revoked` | `rejected` | `wait` | `offline`. Cached per user in `arclog_acc_<uid>` so offline start works till the last known expiry. `showApp()` shows the `#gate` screen when locked. `ro`: Workout tab shows `vPlanOver`, detail page has no edit/delete dock, More page hides rest timer / share / trash, profile hides edit/restore/reset, `save()` and `cloudSave` do nothing, and `RO_BLOCK` catches any leftover buttons. `planBar()` shows on the Workout page in the last 7 days (red in the last 3). "Mera plan" card on the profile page. A 1-minute timer flips the screen the moment a plan ends.
- Admin Clients tab: Pending / Active (fewest days first, red under 7) / Khatam / Band / Log, search, plan chips 30/90/180/365/Unlimited or custom 1–3650 days, Extend, Unlimited, Revoke (confirm), Reject (confirm), resume a revoked plan, WhatsApp number setting. Admin sheets now close on the phone's back button.
- Free-plan limit stays: Firebase cannot block sign-in itself, so a pending client can log in but only sees the gate screen.
- If Abhinav logs in to the app with email/password (unverified email) he is treated like a client: approve his own record as Unlimited from the Clients tab.

### v62: mobile number + admin app
- Signup asks for a mobile number (`#aPhone`), required. `normPhone()` in app.js stores `+91XXXXXXXXXX` (10-digit Indian numbers starting 6–9, also `0…`/`91…`), or `+` with 8–15 digits for other countries. Shown as `+91 98765 43210`.
- Profile (`S.profile.phone`), profile sheet field `#pfP`, shown on the profile page. Users with no number are asked once per session (Baad me allowed; the admin account is not asked).
- `profSync()` copies name/age/gender/phone to `access/{uid}` through `window.cloudProfile()` whenever they differ.
- Google sign-ups have no number: the waiting screen shows a number field (`#gPh`) that saves straight to `access/{uid}`; after approval it fills the profile.
- Admin Clients rows show the number (or "Number nahi diya"); the client sheet has Call (`tel:`) and WhatsApp buttons; search matches numbers.
- When a sheet opens, any toast already on screen moves to the top.
- Deploy note (v61/v62): the `file_upload` tool rejected sandbox paths, so files were rebuilt inside the GitHub upload page from the repo's current files plus line patches, checked by SHA-256, and attached with a `DataTransfer` on the file input. Rules were set in the console's CodeMirror 6 editor via `document.querySelector('.cm-content').cmView.view.dispatch(...)`, then Publish.

### v63: admin adds / edits client numbers
- Client sheet in the admin app: ✎ next to the number, or "+ Number daalo" when there is none. Writes `access/{uid}.phone`, `phoneAt` (ms) and `phoneBy`, and logs `phone` (with the old number) in `access_log`.
- The admin cannot write `users/{uid}`, so the client app takes the number over: `phoneAdopt()` copies `ACC.phone` into the profile when `ACC.phoneAt` is newer than `profile.phoneAt` (or the profile has none). `profSync()` never pushes an older number over a newer admin one. A later edit by the client sets a newer `phoneAt` and wins. Rules allow the client to write `phoneAt` too.
- Test: `t53`.

### v64: admin app in its own repo (fixed: admin opened inside the user app)
The user app's manifest scope is `/arc-log/`, which contained `/arc-log/admin/`, so Android opened the admin inside the installed user app. The admin page now lives in the repo `arc-admin` (`/arc-admin/`, outside that scope) with its own manifest (`id`/`start_url`/`scope` = `/arc-admin/`), icons and service worker (`arcadmin-v1` cache). The user app's More page links there with `target="_blank"`. Changing the user app's own scope was rejected because it can break already-installed user apps. Tests serve both sites: `/arc-log/…` → this repo, `/arc-admin/…` → `ADMIN_ROOT` (default `../arc-admin`). Note: Pages caches files for ~10 min, so a browser that loaded `admin.js?v=N` before a deploy can keep the old copy for a while.

### v65: one phone at a time + admin login kept apart
- **One phone per client account:** on login a phone writes a random id to `access/{uid}.session = {id, at, dev}` and keeps it in localStorage `arclog_sid_<uid>`. `claimSession()` (in `accessCheck`) and the `onSnapshot` watcher log a phone out (`kickOut()`) when the server id is not its own: it first pushes waiting changes (waits up to 4 s for `pending`), clears its id and signs out; the login screen then says why (`sessionStorage arc_kicked`). A normal Logout also clears the id. The admin account is exempt. Rules let the owner write only `session` (`sessionOk`) besides the profile fields. The admin client sheet shows "📱 Login: Android · Chrome · time".
- Limits: this is enforced by the app plus the server-side record; Firestore rules do not tie every read/write to the session id (that would risk losing offline edits), so a modified client could ignore it.
- **Admin login separate from the user app:** both sites share the origin `designer-annapurna.github.io`, so Firebase Auth shared one saved login. `admin.js` now uses `initializeApp(config, 'arc-admin')`, which gives the admin its own saved login. The admin had to log in once more after v65.
- Mock: `fb-app.js` keeps the app name; `fb-auth.js` keeps one saved login per app name (`mockCur`, `mockCur:arc-admin`) and returns the same user object like the real SDK. Test: `t55`.

### v66: one-phone rule made sturdier (bug: after approval both phones stayed logged in until refresh)
- The live `onSnapshot` watcher is no longer the only guard. `sessionCheck()` reads `access/{uid}` straight from the server and runs `claimSession()`: every 90 s while the app is open, when the app comes back to the screen, when the phone comes online, when the access status changes (for example approval), and whenever either side has no session id. A failed session write is retried by the next check.
- The watcher re-attaches itself 5 s after an error, and user checks compare `uid` instead of the user object.
- Logout (normal or kicked) now closes any open sheet. Before, a "profile banao" sheet could stay on top of the login screen and block the Login button.
- A phone with no saved profile now takes name/age/gender/phone from `access/{uid}` (saved at sign-up) instead of asking again.
- Test `t56` uses two browser contexts as two phones (pending → second login → approve → re-login → a phone that gets no live event is still logged out when it comes back to the screen).

### v67: login loading screen, fresh start after login, Logout in More
- `showLoading(text)` (in the `#gate` place, class `.g-load`) shows a spinner from the moment Firebase reports the login (`App.setUser`) until the app or the gate screen appears ("Login ho raha hai…", then "Aapka data aa raha hai…"); after 12 s it adds an internet hint and a Logout link.
- Bug fixed: the history state of the page open at logout (for example More → Profile) stayed, so a refresh after the next login opened that page. `loggedOut()` and a fresh `setS()` now reset history to `ROOT` and the tab to Workout. After logout the login form always switches to Login mode (it stayed on Sign up).
- More page order: Rest timer, Share, **Account (email + Logout)**, Admin app (admin only), Follow, **Delete kiye hue**, Install guide (last). In plan-khatam mode the trash card stays hidden.
- Test: `t57`.

### v68: deleted accounts, admin delete, refresh
- **Client deletes own account:** before the login is removed, the app sets `access/{uid}` to `status: 'deleted', deletedAt, deletedBy: 'self'` (rules allow exactly that for the owner). Name, age, gender, phone and plan fields stay. Workout data is deleted as before.
- **Admin deletes a client:** only from the client sheet when the client is in Khatam or Band ("🗑 User delete karo", with a confirm). The admin app deletes `users/{uid}` and its `workouts` / `runs` (rules now let the admin read and delete them), then sets `status: 'deleted', deletedBy: 'admin'` and logs `delete`. The client's Firebase login cannot be removed on the free plan; if they log in, the app shows the "Account hata diya gaya" screen (`accMode` = `deleted`).
- **Deleted tab** in the admin Clients list (chips wrap onto two lines): details, plan line, approval / sign-up dates, who deleted and when. "Hamesha ke liye hatao" deletes the `access` record itself (confirm, logs `purge`). If that person signs up again they come in as a new Pending request.
- **↻ Refresh** button in the admin header reloads clients, log and exercises; the lists also reload quietly when the admin app comes back to the screen. The email in the header is hidden on narrow screens.
- Test: `t58`.

### v69: fresh start after delete, admin client page, admin redesign
- **Bug fixed:** when the admin deleted a client (their login stays) and later removed the record, the phone still had `arclog_v1_<uid>`; with no data on the server the app loaded that old copy (old name, profile, workouts). Now `accessCheck()` calls `freshStart(uid)` (drops the phone copy and `S` via `App.dropData`) whenever the server has no `access` record or its status is `deleted`. `arclog_pending_profile` now carries `at` and is ignored after 1 day, and it is removed once the pending record is created.
- **Waiting screen asks for details** (`needDetails()` / `detailsForm()` in app.js) when the pending record lacks name, age, gender or phone (new start, Google sign-up). Saved through `cloudProfile()`. After approval the profile comes from `access/{uid}`, so the client is not asked again.
- **Admin's own name for a client:** `admin_notes/{uid} = {name, at, by}` (rules: admin only, so the client cannot read it). The admin types it on the Plan tab while approving, or with ✎ on the client page. Lists and the page show it big; the client's own name is shown small ("Client ne likha: …"). Purge deletes the note too. Log action `name`.
- **Client page instead of a sheet:** `openClient(id)` pushes `{pg:'c', id, sec}`; `routeFromState()` handles back (sheets first, then page → list) and reloads. Tabs: **Plan** (approve / give / extend / unlimited / resume, then reject / access band / delete user), **Details** (all fields, number and name edit, login phone, this client's log), **Workouts** (read-only: totals, last 30 days, last workout, run km, each workout opens to show exercises and sets; read on demand into `WCACHE`, cleared by ↻). Deleted clients get **Details** and **Record** (purge).
- `planFrom` is stored with each plan; the "plan runway" bar (list rows and the page) shows how much of the plan has passed. Extending keeps `planFrom` and the plan label becomes the total days.
- **New admin look** (arc-admin/index.html holds all admin CSS): Anton for screen titles, client names and numbers; amber = admin / pending, green = active, red = khatam, sky = unlimited. Bottom nav (Clients · Exercises · Record) with the pending count; icon buttons in the header (↻, Install, Logout with a confirm); an alert strip when plans end within 7 days; filter pills with counts; search; WhatsApp number setting at the bottom of the list. On the client page the nav is hidden and toasts show at the top.
- Deploy note: the workspace was reset once; it was rebuilt from `arc-log-handoff.zip` plus the last `arc-vNN.zip`. Big patches were sent to the GitHub upload page as gzip+base64 in three localStorage chunks, unpacked with `DecompressionStream`, applied and SHA-checked before upload. raw.githubusercontent.com can serve a stale copy for a few minutes after a commit; check with the contents API instead. The Chrome extension was not allowed to open github.io this time, so the live site was checked only through the successful Pages builds.
- Tests: `t59` (new), old admin tests adapted to the page (`L(ad)` goes back to the list).

### v70: PT onboarding and Sunday check-in
- **Who gets PT:** approval stays for everyone as before. PT is opt-in and only for clients the admin turns on: `access/{uid}.isPTClient` (+ `ptAt`, `ptBy`; admin only, rules stop the client from setting it). The admin turns it on with the "PT client bhi banao" box while approving, or later with the switch on the client page's **PT** tab. `accFrom()` passes it to the app as `ACC.pt`.
- **Data:** `pt/{uid} = { a: assessment, submittedAt, updatedAt, requestAt, requestNote, source: app|link }` and `pt/{uid}/checkins/{Sunday YYYY-MM-DD} = { week, at, updatedAt, weightKg, energy 1-5, pain, painNote, feedback easy|right|hard|confusing, feedbackNote, nextDays 0-7, nextNote }`. Read: the client and the admin only. Client writes: the request fields any time while pending/active; the form and check-ins only with PT on and a running plan. The assessment keys: name, age, gender, hUnit, heightCm, weightKg, targetKg, goal (fatloss|muscle|stamina|marathon|general), level, daysPerWeek, sessionMin, setup (gym|home_none|home_db|run_only), injuries[], injuryNote, conditions[], conditionNote, diet (veg|egg|nonveg), sleepHrs, job (desk|active). Self-delete and admin delete remove `pt/{uid}` and its check-ins; purge removes `pt/{uid}` too.
- **User app:** a 5th bottom tab **PT** between History and Progress (`vPT()` in app.js, the "PT" block). Not PT → "Opt for PT" page (how it works, request with an optional note, WhatsApp). PT on → assessment form first (`sub='form'`, chip choices, cm/feet, checks with messages under each field), then "Mera PT" (this week's check-in card, workout days this week vs target, form summary with Edit, check-in list). The **Sunday check-in** (`sub='ci'`) is due from Sunday until filled, for weeks whose Sunday came after the form; a strip on the Workout page asks for it (or for the form) with "Baad me" for the day. Unsaved form/check-in → the same save / chhod do / bharte raho warning on tabs, profile button and the phone back button (`ptDirty()`, `askLeavePT()`). A phone copy sits in `arclog_pt_<uid>`.
- **Link `?mode=pt`:** the app strips it, keeps `sessionStorage.arc_go_pt`, shows a PT note on the login screen, sends a PT request (source `link`) as soon as the account exists (even while pending), says so on the waiting screen, and opens the PT tab once the app is ready. Share: `https://designer-annapurna.github.io/arc-log/?mode=pt`.
- **Admin:** PT filter pill and a green "PT requests" strip on the list, badges (PT / PT · form baaki / PT request), the PT tab on the client page: switch, request info, **AI coach** card (Copy Initial AI prompt, Copy Weekly AI update, both open a preview sheet; the copy time and the client's AI chat link are kept in `admin_notes/{uid}` as `aiInitAt`, `aiWeekAt`, `aiChatUrl`), last-7-day numbers, the check-in timeline (each week with that week's workouts vs target and run km, pain in red), and the form with injuries and health shown in a red "Dhyan rakho" box. Clearing the admin's own name keeps the note doc when it has the AI link. Log actions `pt_on`, `pt_off`; approve logs `pt: true`.
- **Prompts** (`initPrompt`, `weekPrompt` in admin.js): English instructions, the AI writes plans in simple Hinglish with English exercise names, keeps the profile and medical limits for the whole chat; the weekly one has last 7 days vs the 7 before (days vs planned, sets, volume, sessions with sets, PRs, runs with pace) and the latest check-in with weight change vs previous, start and target.
- Mock `serverTimestamp()` now returns `Date.now()`. Tests: `t60` (user PT), `t61` (admin PT).

### v71: PT tab for everyone, many goals, habits, gender buttons
- The PT tab was already shown to every client; the opt-in page now says **Apply for PT**. `access.ptAt` (the last PT on/off time) is passed to the app as `ACC.ptAt`: a request older than that counts as done, so after the admin turns PT off the client can apply again (with a note that the old form stays), and the admin list does not show the old request as new (`hasReq()`).
- Assessment: `goals` is now a list (one or more, in the order picked; the chips show 1, 2, 3). Old forms with a single `goal` still read fine (`goalsOf()` in admin.js). New **Aadatein** section: `smoke` none|some|daily, `alcohol` none|some|weekly|often, `tobacco` none|some|daily (all required) and `habitNote` (optional, 500 chars). Admin shows them in the form, in the red "Dhyan rakho" box when daily / weekly / often, and in the initial AI prompt ("Goals (client's priority order)", "Habits").
- Gender is now four buttons in one row (`genderPick(id, value)` in app.js: a hidden input with the old id keeps `.value` working) on sign-up, the waiting-screen details form, the profile sheet and the PT form. Tests click `[data-gfor=ID] [data-gv="Male"]` instead of `select_option`.
- Rules: the form may hold `goals` (list, max 5), `smoke`, `alcohol`, `tobacco`, `habitNote`. Test: `t62`.

### v72: the admin's email is a normal client in the user app
- Before, `adv12rocks@gmail.com` in the user app skipped everything (`admin: true`, always Unlimited, no session, no profile copy, no PT). Now it goes the same way as every client: pending record, details on the waiting screen, approval in the admin app (it appears in the admin list like anyone), plan days, one phone at a time, profile in `access/{uid}`, PT apply / form / check-in, self-delete note.
- The only difference left: `ACC.adminLink` (from `adminLink()` in cloud.js) shows the "Admin app" card on the More page. `setAccess()` forces `admin: false`, and an old saved copy with `admin: true` is ignored at start.
- The rules still let the admin email read and write everything (needed by the admin app), so in the user app the screens, not the rules, keep this account to its plan. Test: `t63`.

### v73: profile first, exercise notes, fixed add button, Update button, History "+ Workout jodo", scroll, back button
- **Profile required:** `profNeed()` (plan running or ended, `needDetails()` true and the phone's profile incomplete) makes `LOCKED()` true, so the gate shows "Pehle apni profile poori karo" with the details form (naam, age, gender buttons, mobile). Saving it writes `access/{uid}` and `S.profile`, then the app opens. The old "Baad me" profile popup after login is gone.
- **Exercise notes:** every exercise in a running workout, History edit and the saved-workout editor can have a note (`it.note`, 300 chars; v74 changed how it is written, see below). Notes go into the finished workout, show on the History detail page, carry over from a saved workout and "Dobara karo", show in the admin workout list and go into the weekly AI update.
- **"+ Exercise jodo"** is a fixed button at the bottom (`ADD_FAB()`, `.add-fab`) in a running workout, the saved-workout editor and History edit (above the dock there). It moves up when the rest timer shows (`body.resting`) and hides while the phone keyboard is up (`body.typing`: a field has focus and the visual viewport got 150px+ shorter). Toasts sit above it.
- **Update button:** History edit and editing an existing saved workout show "Update" instead of "Save". Grey (`.upd.off`) while nothing changed: tapping it just leaves edit mode. Green after any change: tapping saves and leaves. `updBtn()` runs after every input / change / click. New items still say "Save karo" / "Save".
- **History → "+ Workout jodo":** `go('history', 'e:new')` opens the History editor with an empty draft (`newWorkoutDraft()`, today, an hour long). No delete button; `hSave(null)` creates the workout.
- **Scroll:** `SCROLL` keeps each page's place (`tab|sub`). Back returns to the same place; switching tabs returns to where that tab was left; a new inner page, or tapping the tab you are on, starts at the top.
- **Back button:** a sheet that opened by itself (shared-workout link, etc.) got its history entry without a tap, and Chrome skips such entries, so back closed the app. Such sheets are marked `data-unsafe`; the first tap inside one makes the entry again (in the `pointerdown` listener, which also moved out of `go()` where it was added again on every call).
- **More (profile page):** "Saara data mitao" is now its own card below the social links and above "Account delete karo".
- **PT form:** new required `train` (gym | run | both: "Kya karna chahte ho?"), shown in admin and in the initial AI prompt ("Wants to do"). Rules allow `train`.
- **Update banner:** both apps check for a newer version when they come back to the screen (and every 15 min); if there is one, a top banner offers "Update karo" (reload). An admin app left open on v70 had shown an empty goal, because v70 read only the old single `goal`.
- Test: `t64`.

### v74: note sheet, "Pichhla" only while working out, copy a saved workout, back on a shared link
- **Notes, new look:** a pencil icon on each exercise (yellow when there is a note) opens a sheet (`noteSheet()`): quick tags (Seat / machine setting, Grip, Tempo, Form cue, Dard / khinchav) that start a line, a 300-character box with a counter, "Note save karo" and "Note hatao". A saved note shows as a yellow strip under the exercise name (`noteStrip()`); tap it to change. Read-only strips on the saved-workout page and the History detail page. The inline note boxes of v73 are gone.
- **"Pichhla" (last time) only in a running workout:** History edit has no Pichhla column or last-time placeholders (`showPrev` in `exCard()`, `.sets.noprev`), and the saved-workout page shows the note instead of "Pichhli baar".
- **Copy a saved workout:** "Copy" button at the top of a saved workout's page (`dupRoutine()`): "Name (copy)" (or "(copy 2)" …) right below the original, then its editor opens. Blocked when the plan has ended.
- **Back on a shared-workout link:** the sheet gets a `CloseWatcher` (Android Chrome 120+), so the first back press closes it and shows the Workout page instead of leaving the app. The history-entry fixes now run on `click` (not `pointerdown`), because a touch only counts as a tap for Chrome once the finger lifts.
- Test: `t65`.

### v75: keyboard-safe add button, note swipe, labelled icons, Duplicate with a name
- **Keyboard:** `kbCheck()` sets `--kb` (keyboard height drawn over the page, from `visualViewport`) and `body.kbover`; the "+ Exercise jodo" button then sits just above the keyboard instead of hiding.
- **Notes:** the note button is a notepad icon with the word "Note" under it. A note is removed like a set: swipe its yellow strip left and tap the red delete (`noteSwipes()`); the sheet has no "Note hatao". Saving an empty or unchanged note closes quietly. `swipeable()` now ignores a swipe that starts inside an inner swipe row (note strip inside a saved-workout row).
- **Where notes show:** saved-workout page (a full-width strip under the row, not squeezed beside the image), History detail, and the Workout page card when "Sab dikhao" is open (`.rc-note`).
- **Running workout top:** the Share and rename icons carry labels ("Share", "Naam"); the hint line explains Note, swipe and ⋮.
- **Saved workout page:** ⋮ (top right) → "Duplicate workout" → a sheet asks the name (the original's name filled in, selected) with "Save karo" (back to the list) or "Save karke aur exercise jodo" (opens the editor). The copy goes to the **top** of the list (`S.routines.unshift`). Same names are allowed.
- Test: `t65` (updated).

### v76: English + Hinglish, tab remembers its page, no scroll jump, drag needs a hold
- **Two languages.** The app is still written in Hinglish. **English is the default.** The choice is the first card on More ("Language": English | Hinglish), stored in `localStorage 'arclog_lang'` (`en` / `hi`). Switching reloads the page. The login screen follows it too. The admin app stays Hinglish.
- **How English works (`i18n.js`, loaded after `howto_en.js`, before `app.js`):**
  - A `MutationObserver` swaps Hinglish for English on screen: text nodes plus `placeholder` / `aria-label` / `title` / `alt`. Typed text in inputs and textareas, and anything inside `[data-noi18n]`, is left alone.
  - `D` maps Hinglish to English. `{}` in a key is a changing part (name, number); the part itself is translated again if it is a key.
  - For sentences built from several pieces of markup (bold words in the middle), `app.js` uses `L(hinglish, english)` instead (install steps, plan bar, running-workout hint, streak label, picker button, share image text, note tags). `window.LANG`, `window.L`, `window.T(text)` and `window.setLang(l)` are global.
  - **When you add Hinglish text to `app.js` or `cloud.js`, add its English to `D` in `i18n.js`** (or use `L()`), or it shows in Hinglish in English mode. `dev/t67.py` scans the main screens for left-over Hinglish.
  - Exercise steps: `howto_en.js` is an English copy of `howto.js` (same logic, `window.exStepsEn`). Keep both in step when adding exercises. Steps typed in the admin app show as typed.
  - WhatsApp messages to Abhinav stay Hinglish on purpose.
- **Tab memory:** each bottom tab remembers the inner page it was left on (`TABSUB`): a saved workout's page, a History workout, a More page (profile, trash, share). Coming back from another tab opens it again; tapping the same tab again goes to the main page. Not remembered: the editor (`routine`, `e:...`) and the PT form / check-in.
- **Scroll jump:** `history.scrollRestoration = 'manual'`, so the browser no longer shows the top first and then jumps down.
- **Drag to reorder:** the ⠿ handle must be held ~0.23 s (it lights up, `.grip.arming`); moving more than 10 px before that cancels it, so a scroll does not start a drag.
- Tests: `t66` (tab memory, scroll, drag), `t67` (English everywhere, switch). Older tests run in Hinglish: `t50.route` adds `arclog_lang='hi'` unless `ARC_LANG=en`; tests with their own route add it with `add_init_script`.

### v77: admin name fixed, new profile page, PT home look, note remove check, reps up to 1500, dips
- **Admin name:** the name in "Aapke liye naam" is always saved at approval (`admin_notes/{uid}.name`), even if it is the client's own name, so a later change of the client's profile name no longer changes it. On load, `freezeNames()` saves the current name for approved clients who had none. The client's own name still shows under it ("Client ne likha") when different.
- **Profile page (gate):** drawn avatar that shows the initials as the name is typed (no emoji, which looked blurry on Android), fields with icons like the login form, age and mobile side by side, one card. Gate icons are SVG too (`GIC`).
- **PT:** Apply card buttons have a gap (`.pt-acts`). PT home: "Mera form" = weight / height / schedule tiles, goal and setup tags, health rows with a green / yellow dot (`ptFormCard`); "Check-ins" = weight line + one row per Sunday with date tile, weight change (green when it moves toward the target), energy bars, feedback, pain (`ptCiCard`).
- **Assessment answers are English** in both languages (`PTO` labels, pain Yes/No, gender "Prefer not to say" shown for the stored value "Batana nahi"). Questions still follow the language.
- **Notes:** removing a note asks "Ye note hatana hai?" first; No closes the swipe. The strip is now opaque while swiping (the red no longer shows through), slides out, then the gap folds shut.
- **Reps:** limit 1 to 1500. Ticking a set with more than 100 reps asks first (`toggleSet(i, si, sure)`).
- **History:** "+ Workout jodo" moved into a ⋮ menu next to "Is mahine ke workouts" (`histMenu`).
- **Progress picker:** the muscle chips row no longer gets squashed by a long list. Graph title translated in English.
- **Library:** "Chest Dip" → "Chest Parallel Bar Dip", "Weighted Dip" → "Chest Parallel Bar Dip (Weighted)" (same ids, `imgName` keeps the photo and steps). New: "Shoulder Parallel Bar Dip" and "Shoulder Parallel Bar Dip (Weighted)" (no photo yet; steps in both how-to files). Weighted ones carry `k:'wr'`; admin `autoType` respects `k`. "Dumbbell Shoulder Press" photo removed from `PHOTOS` (it was the seated one).
- Tests: `t68` (user app), `t69` (admin name); `t64`, `t65`, `t67` updated.

### v78: Gemini images for the last three exercises
- New images: `dumbbell-shoulder-press` (standing; replaces the seated picture removed in v77), `shoulder-parallel-bar-dip`, `shoulder-parallel-bar-dip-weighted`. Every built-in Chest / Back / Legs / Shoulders / Arms exercise now has an image.

### v79: Gemini images for every exercise that had none
- 65 new images (all of Core, Full body and Cardio), made in Gemini in his Chrome. Every built-in exercise now has an image.
- How it was done: one Gemini chat with two reference images from `img/` attached, then one message per exercise ("Next image. Same style …"). A small loop in the page sent the next prompt when the image for the last one appeared (image found by its position after its prompt text, because Gemini's image URLs change when the chat re-renders). Start a new chat about every 12 images: longer chats drifted (bald, faceless figure; shoes; sketchy look). Results were shown 8 at a time in a full-screen grid in the page, saved with a zoomed screenshot, cut into tiles, edges trimmed 4px, near-white to white, 320px webp q80.
- Cardio and some Full body images show shoes; the rest are barefoot like the older images.

### v80: minimal Workout page, Note toggle, PT reports, admin cards
- **Workout page:** the "Pichhla workout" card is gone. The hero shows "Is mahine workouts" and **Last workout** (Aaj / Kal / N din pehle + name; tap opens it in History). Search of saved workouts sits behind a 🔍 button at the right of "Mere workouts" (`rSearchOn`); ✕ or Escape closes it and clears the search.
- **Running workout:** notes from the saved workout always show. The **Note** button is behind a third ⋮ toggle "Note likho" (`UI().notes`, like sequence and superset). "+ Exercise jodo" lost its dark ring outside the green border.
- **Library:** "Decline Bench Press (Smith Machine)" (`Chest`, new `y` id at the end of `EXTRA`), image from Gemini.
- **PT form:** new injury choice "Recent accident / injury" (`accident`). The gutka / khaini / tobacco question is gone (old forms keep the value; admin shows it only if present). Smoking / alcohol show only in the form itself, not on the PT home.
- **Reports for the client:** the admin writes a report for the assessment form and for each Sunday check-in (PT section of the client page: "+ Report likho" / "Badlo", up to 2000 characters, empty = delete). Stored in `pt/{uid}/reports/{'form' | Sunday id}` = `{ text, at, by }`; rules: owner and admin read, admin writes, owner may delete (account delete). The client sees "Abhinav ki report" on the PT home (newest first, "Nayi" badge until seen). Account delete (both apps) removes reports too.
- **Admin:** client cards redesigned (name / number / PT tag, days left on the right, a full-width bar that shows how much of the plan is LEFT: green, amber under 7 days, blue gradient for unlimited). The plan card on the client page now really shows its bar (it was an inline span with no width) plus "Shuru · used / total din · Khatam". "Last workout" counts calendar days (Aaj / Kal / N din · date); before it said "Aaj" for a workout 23 hours ago.
- `App.ptReload()` reloads PT data (tests). Tests: `t70`; `t44`, `t60`, `t62`, `t64`, `t65`, `t67`, `t68` updated.

### v81: full QA pass (bug fixes, no new features)
- **QA tools:** `dev/audit.py` opens ~56 pages and sheets and reports JS errors, sideways overflow, buttons with no name, small targets, controls under the bottom bar or docks, broken images, duplicate ids and leftover Hinglish in English mode (`OUT=… W=360 H=640 LANG_UI=en|hi python3 dev/audit.py`). Run it at 360, 390 and 412 widths in both languages. `dev/t71.py` covers edge cases (see below).
- **Rest timer dock** no longer covers Cancel / Finish at the bottom of a running workout (`body.resting` gets extra bottom padding).
- **Week strip** on the Workout page no longer marks days before the first ever workout as red "skip" (same rule as the History calendar). A new user sees no red days.
- **Hero label** "Is mahine" / "This month" (the old label wrapped to two lines at 360 px).
- **New plan page:** the red "Workout delete" button is now **Cancel**. An empty new plan just closes; with a name or exercises it asks "Ye naya workout save nahi hua. Chhod dena hai?" and does not go to Deleted items.
- **Error toasts** (red) are removed when you move to another page, so they don't follow you to another tab.
- **Limit messages** have proper English ("Enter reps between 1 and 1500"; the old template gave "Enter Reps between 1 1500 and reps"). English error toasts get the red style too (`toastKind`).
- Toasts ending in ✓ are translated (`tr()` tries the key with " ✓").
- Set column headers (Set / Last / kg / Reps / ✓) are 32 px tall tap targets.
- **Admin:** at 360 px the header logo no longer wraps to two lines; below 400 px the Install button shows only its icon.

### v82: supersets in sync, plan updates from a running workout, share from History, clearer hero
- **Superset sets:** "+ Set" on one exercise of a superset adds a set to every exercise in it (running workout and History edit). Removing a set already asked and removed it from all. In the plan editor the sets stepper / typed number changes every exercise of the superset. Making a superset evens out the set counts (highest wins).
- **Running workout → saved plan:** `S.active.rid` remembers which plan it started from. On Finish, exercises that were added during the workout (and have a done set) are offered for the plan in the "Workout done" sheet ("Haan, saved workout me jodo" / "Nahi, sirf aaj ke liye"). `addToPlan()` puts them at the same place (after the plan exercise done before them), with the number of sets done (1–12), superset and note.
- **Share from History:** share button in the workout detail dock (also on a read-only plan). Link works like a plan link (`histAsPlan`; the link id is kept on the workout as `w.share`). The story image says "WORKOUT DONE · date", time · sets · kg, and the best set of each exercise.
- **PT form:** "Both" is now **Hybrid** (key stays `both`); "Health" is now **Medical issues** (form section, PT home row, admin).
- **Progress picker:** swipe the list left/right to change body part, like the Add exercise picker.
- **History:** more space above and below the ⋮ button.
- **Workout hero:** greets by first name. Two clear tiles ("Workouts this month", "Last workout" + name). A new user sees 3 short steps instead of zeros. The week strip has a "This week" label and a legend (Worked out / Missed).
- Tests: `t72`.

### v83: reports list, Progress clean-up
- **Reports from Abhinav:** the newest weekly report is open, the next two are closed, and older ones plus the assessment-form report sit behind "Purani reports (N)". With fewer than 3 weekly reports the form report shows in the list.
- **Progress:** the small week boxes under the weekly streak are gone. The exercise picker sheet keeps one height when you switch body part (it no longer jumps up and down). PR / Est. 1RM / Sessions tiles open a short explanation with the user's own numbers (`pstInfo`), like the set column headers in a running workout.
- **Chart:** y-axis uses round steps (1, 2, 2.5, 5 × 10ⁿ) so two labels never show the same number; a single workout shows one date in the middle.
- English plurals: "1 workout done this week", "1 time".
- **Firebase cost note:** the free plan's Firestore limits are 50k reads, 20k writes and 20k deletes a day and 1 GiB stored. The app reads every workout of the user each time it opens (`load()` in cloud.js) and checks the session every 90 s, so reads per user grow with their history; writes come mostly from the running workout (saved 0.8 s after each change). If reads get close to the limit, load only workouts changed since the last sync and read the rest from the phone's cache.
- Tests: `t73`.

### v84: new Workout hero, back from last workout, save a History workout as a plan, PT tick
- **Workout hero (`.hero2`):** a weekly goal ring (days with a workout this week / goal; tap to set 1–7 days, saved as `S.settings.goal`; default = PT form's days per week, else 4; turns gold when the goal is met), "N workouts this month" in big numbers, and a Last workout card (photo of its first exercise, when, minutes, sets). The week strip only shows done days and today (no red "missed" days). A new user sees "Start your first workout" next to an empty ring.
- **Last workout → back:** `openFromHome()` turns the Workout page's guard history entry into the History list and pushes the workout on top, so back goes Workout card → workout → History list → Workout. Only one entry is pushed per tap because Chrome skips entries added without a tap; the capture click listener leaves `[data-a=lastW]` taps alone.
- **History share sheet:** third option "Saved workouts me jodo" (not on a read-only plan) makes a plan from the done sets (sets count, supersets, notes). If a plan with the same exercises / sets already exists it says so; if the name is taken the date is added, e.g. "Push day (16 Dec)".
- **PT tab:** "PT chalu hai ✓" pill replaced by a green tick next to "Mera PT".
- Tests: `t74`; `t70` selectors updated.

### v85: hero fixes
- **Ring goal was different after a refresh:** the first render after a refresh ran before the PT data was loaded, so it fell back to 4. `weekGoal()` now also reads the PT copy saved on the phone (`ptKey`), so refresh and tab changes show the same goal.
- **Hero layout:** ring on the left, Last workout card on the right ("Last workout" + a green day chip, name, minutes · sets, round photos of up to 3 exercises + "+N", and a › button), week strip under both. "Workouts this month" was removed from the hero at the owner's request. A new user sees "Start your first workout" text in place of the card.
- **Progress tiles:** the "i" is a 20 px round badge in the top-right corner of each tile.
- `t74` checks the goal after tab change / refresh / tab change.

### v86: admin app redesign + client payments
- **Navigation:** bottom bar is now **Clients · Payments · More**. Exercises and their change record moved into **More** (with the WhatsApp number setting and Logout); the exercise pages have a "‹ More" link and keep the "+ Nayi exercise" button.
- **Clients home:** three tiles on top: Active (opens the Active list), PT clients (opens PT), "₹ … <month> me aaye" (opens Payments). Filter chips are one scrolling row. Client cards: avatar with a status ring, name, number, PT tag, and a coloured "days left" pill on the right. **No plan progress bars** anywhere (cards or client page); the client page shows days left with start / used / end as text.
- **Payments:** Firestore `payments/{id}` = `{ uid, name, amount (whole ₹), mode 'upi'|'cash', date 'YYYY-MM-DD', note, at, by }`, admin only (rules: `match /payments/{id} { allow read, write: if isAdmin(); }`). Payments tab: month switcher, month total, compare with last month, UPI / Cash split with a bar, list by day. "+ Payment" sheet: client search (or fixed from the client page), amount (digits only, ₹1–₹10,00,000), UPI (default) / Cash, date (today default, no future), note; shows the client's last payment as a one-tap amount. Tap a payment to edit or delete it. Every add / edit / delete also writes an `access_log` line (`pay`, `payEdit`, `payDel`).
- **Client page:** new "₹ Paise" section: total paid, number of payments, last payment, "+ Payment likho", and the list. After giving / extending a plan, the Plan section shows a card "Plan de diya ✓ Paise mile?" (`PAYASK`) whose button opens the payment sheet with the plan as the note; × hides it, and it goes away once a payment is saved.
- Tests: `t75` (admin, run with `W=360` too); `t50`, `t52` now reach Exercises / WhatsApp through More.

### v87: workout links an AI (or anyone) can write
- New link type `#w=<text>` next to the Share button's `#r/<id>`. No server: the workout is inside the link. Text = parts joined by `;` (or new lines): first the workout name, then one part per exercise `Name*sets~note`, optional `A:` / `B:` … prefix for supersets (neighbouring exercises with the same letter). `+` or `%20` = space; " x 4" / "×4" also work for sets; no sets = 3; sets 1–12; max 40 exercises.
- `parseWLink()` turns the text into the same shape as a stored share; the existing preview sheet ("Add to my workouts") shows it, now with each exercise's note and "New exercise (not in the list)" for names it could not match.
- `matchEx()`: exact name (case / spaces / brackets ignored), then the same name without the bracket (e.g. "Romanian Deadlift (Barbell)" → "Romanian Deadlift", choosing by bracket or equipment), then one clear best search match; otherwise a custom exercise is created on Add. Notes from the link are saved on the plan's exercises.
- **`ai-guide.txt`** (served at /arc-log/ai-guide.txt) teaches another AI the link format, the rules for writing it, the example, what to reply, and the full exercise list (generated from the library, hidden ones left out). Regenerate the list when the library changes.
- Tests: `t76`.

### v88: three new exercises with Gemini images
- **Sit-to-Stand (Bench)** (Legs, Bodyweight, reps), **Treadmill Walk (minutes)** (Cardio, Machine, time in minutes; the old list only had Incline Treadmill Walk), **Shoulder Blade Squeeze** (Back, Bodyweight, reps). Added at the end of `EXTRA` (ids y269–y271).
- Images made in Gemini in his Chrome (same chat, two reference images: shoulder-parallel-bar-dip and bench-dip), saved as `img/sit-to-stand-bench.webp`, `img/treadmill-walk-minutes.webp`, `img/shoulder-blade-squeeze.webp` and listed in `imgs.js`.
- How-to steps in both languages: Sit-to-Stand at the top of `legs()`, Shoulder Blade Squeeze at the top of `back()`, Treadmill Walk in the name table (Cardio uses the name table) in `howto.js` / `howto_en.js`.
- `ai-guide.txt` exercise list regenerated (329 exercises).

### v89: slow walk and three leg stretches
- **Slow Walk (minutes)** (Cardio, Bodyweight, minutes), **Quad Stretch (seconds)**, **Hamstring Stretch (seconds)**, **Calf Stretch (seconds)** (Legs, Bodyweight, seconds). Added at the end of `EXTRA` (y272–y275). Gemini images (same chat as v88), how-to steps in both languages (stretches at the top of `legs()`, Slow Walk in the name table).
- **Shoulder Blade Squeeze** image replaced with the one the owner sent (back view with arrows).
- `ai-guide.txt`: list regenerated (333 exercises); the time rule now mentions "(seconds)" stretches.

### v90: owner's list of 18 Dec
- **New exercises:** Spider Curl (Barbell) (Biceps), Overhead Cable Tricep Extension (Hammer Grip) (Triceps, V-bar), Close-Grip Pull-up (muscle set to **Biceps** as asked). The old "Spider Curl" is now "Spider Curl (Dumbbell)" and "Overhead Cable Tricep Extension" is "Overhead Cable Tricep Extension (Rope)" (same ids, `imgName` keeps the old photo / steps). Gemini images, steps in both languages (name table). `ai-guide.txt` list regenerated (336).
- **Share keeps notes:** `sharePayload`, `activeAsPlan` and `histAsPlan` now carry each exercise's note; adding a shared workout saves them.
- **Exercise picker:** picked exercises show 1, 2, 3… (pick order) instead of a tick, stay on top in that order, and are added in that order.
- **2.5 kg check:** ticking a set whose weight is not a multiple of 2.5 kg asks "… kg likha hai, jo 2.5 ka multiple nahi hai. Sahi hai?" once (`toggleSet` `sure` is now a bit mask: 1 = weight ok, 2 = reps ok).
- **Finish → saved plan:** besides exercises added in the running workout, plan exercises that were **removed** from it (every plan exercise is copied in at the start, so a missing one was taken out) are listed; "Haan, saved workout update karo" adds the new ones (same place) and removes the removed ones.
- **Plan editor cards** show body part · equipment under the name.
- **Workout cards** (My workouts and the share list) always have "Sab dikhao" when they have exercises, also short supersets that were cut off with "…".
- Tests: `t77`.

### v91: owner's list of 19 Dec
- **PT form:** "Goal aur level" card now asks Goal first, then "Kya karna chahte ho?" (Gym / Running / Hybrid), then the level: Gym → "Training ka level", Running → "Running ka level" (Beginner = new / under 5 km non-stop, Intermediate = 5–10 km regularly, Advanced = half marathon+), Hybrid → both. New field `a.runLevel` (Firestore rules: `runLevel` added to the `ptFormOk` key list; **rules must be published before this app version**). Run-only forms save no `level`. Old forms (train run + `level`) are read as running level. Admin shows it via `lvlOf(a)` (also in the AI profile prompt).
- **Exercise name = photo:** tapping an exercise name (class `exn`, `data-exn`) opens the how-to page wherever the photo does (plan view, plan editor, running workout, History detail, deleted items). Not in the picker (a tap there picks).
- **Instructions made visual:** the column / Progress "i" sheets are now `infoSheet()`: icon, one-line meaning, a sample set row with that column lit (or PR bars / 1RM formula / session dots), "Aapka …" box, short tick points. Page hints are `tips()` rows with a gesture icon (swipe, grip, chain, ⋮, note, tap). How-to steps: first sentence bold, joined by a line.
- **New user:** only one example plan, "Full body (example)" (Leg Press, Bench Press, Lat Pulldown, DB Shoulder Press, DB Curl, Tricep Pushdown).
- **Back on a running workout:** never leaves. A `CloseWatcher` sits on the running-workout page while no sheet is open (Android back goes to it first), plus the old history guard; both open `exitAsk()`: Finish / Cancel explained, "Workout jaari rakho".
- **Swipe Delete:** Delete fires on finger lift; the same tap's click then landed on the new confirm sheet's backdrop and closed it (worse after a long hold). Now a sheet ignores backdrop taps for 450 ms after opening, a short `GHOST` window eats that click, long-press menu / text selection are blocked on swipe rows, and Delete also works from the click if the lift was lost.
- **Picker:** closing it (back, tap outside, drag down) with picked but not added exercises asks: "Haan, jodo" / "Nahi, chhod do" / "Chunte raho". Modal API: `m._ask()` + `m._guard(proceed)`; `close(true)` skips the guard.
- **Tour:** `tourStart()` — 14 steps (welcome, weekly ring, Abhi shuru karo, Plan banao, Mere workouts, running-workout picture, how-to picture, History, PT, Progress, More, profile, "Tour dobara", done) with Aage / Peeche / Skip; spotlight on the real element. Auto once for a new user (no workouts / runs) after login (`S.settings.tourSeen`); More → "App ka tour". Back / Escape ends it. Tests: the mock sets `arclog_notour` unless the page URL has `?tour`.
- Tests: `t78`.

### v92
- Running-workout back sheet (`exitAsk`) has no Finish / Cancel buttons any more (it only explains the two buttons at the bottom of the workout) and just "Workout jaari rakho". Back while the sheet is up closes only the sheet: the sheet opens its own `CloseWatcher` (destroyed when the sheet goes); the page watcher comes back after it. `t78` checks back → sheet → back → closed → back → sheet.

### v93
- **PT form / check-in:** back, a tab tap or the profile button never sends and never asks: `ptDraftKeep()` stores the draft on the phone (`localStorage arclog_ptd_<uid>_form` / `_ci_<sunday>`), toast "Draft save hua. Form abhi bheja nahi gaya." Opening the form again merges the draft and shows a yellow "Draft" note. Only the submit button sends, only when `ptCheck()` is empty; the button shows "Form bhejo · N baaki" (grey) until then (`ptCta()`). A successful send deletes the draft. (The old save / discard sheet `askLeavePT` is now just keep-draft-and-go.)
- **Exit sheet:** Cancel box first, then Finish (same order as the buttons at the bottom of the workout).
- **Sheets:** a sheet dragged down whose close was refused (picker → "Chunte raho") slides back up.
- `render()` clears `view.oninput/onchange` (a running workout's handlers threw on PT form inputs).
- Tests: `t79`.

### v94: Running section (PT Phase 1, step 1)
- **Owner's Phase 1 list (19 Dec), agreed:** A diet form (separate form), B diet plan (admin: targets, Indian food list, meal-wise plan with 2-3 options, templates, notes, history), C client diet: "Aaj ka diet" card, meal ticks, swap option, diet % in Sunday check-in, calories/protein shown to the client too (17 water tracker and 18 grocery list dropped), D training plan: weekly plan from the coach, "Aaj ka workout", rest day, "Week 3 / 12" counter, running plans, "naya plan aaya" (25 phases dropped), E coach note on workouts, coach card, welcome message, WhatsApp button, F monthly body measurements + graph, monthly report card, milestones, G plan end date for the client, PT "gold" look. Order: Running → training plan → diet → the rest.
- **Running group** in the library (`muscle: 'Running'`, picker chip "Running"): Easy Run, Long Run, Recovery Run, Tempo Run, Progression Run, Time Trial, Intervals, Fartlek, Hill Repeats, Strides, Run-Walk, Treadmill Run, Outdoor Walk. Gemini images (shoes on) + steps in both languages.
- **Set type `kt`** (any Running exercise, or `k: 'kt'`): `s.km` = distance (0.05–100, 2 decimals) and `s.r` = time in **seconds** (10 s–24 h). The time box is text: 28:30, 28.30 (min.sec), 1:05:10, or a plain number = minutes (`parseClock`), shown back as m:ss (`fmtDur`). Pace = r / km (`runPace`, `paceTxt`). One set = one run or one round of intervals. `hasW` stays false for runs, so kg volume / 1RM ignore them.
- Running workout: columns Set · Pichhla · km · Time · ✓, pace line under a filled set, footer "Lamba / Tez" (`runBests`). Finish: PRs "sabse lamba" / "sabse tez pace". Finished-workout third number is km when there is no kg volume (`bigStat`). History detail shows "5 km · 28:30 (5:42 /km)". Progress for a run: Longest (km), Best pace, Sessions, graph of the longest run per day (`vProgressRun`, info sheets `runInfo`). Column info sheets explain km / time typing. Admin `setText` and type list know `kt`. `ai-guide.txt`: Running rules + list (350).
- Tests: `t80`.

### v95: run time sheet, run PRs in full, Training plan (PT Phase 1, step 2 = D)
- **Picker order:** chips are Sab, Running, then body parts (app picker, Progress filter, admin exercise list, admin plan picker).
- **Run time entry:** the Time cell of a run set is a button (`data-a=rt`) that opens `runSheet(A, i, j)`: distance box + quick km chips (1, 2, 3, 5, 10, 21.1), a "Time daalo / Pace daalo" switch, big ghante / min / sec boxes (digits only, 2 digits jump to the next box, >59 shows red), live pace (or live time from the pace × km), inline errors (no toast). "Save + set done ✓" / "Sirf save karo". Back / drag / tap outside keeps a complete valid entry (toast "Time save ho gaya"). New generic hook: a modal's `_beforeRemove()` runs when back (popstate) removes it. Tapping ✓ on a run set with km or time missing opens the sheet.
- **Run PRs in full:** `runBests()` now also returns `long` and `fast` sets ({km, r, t}); `runTxt(s)` = "8 km · 42:00 · 5:15 /km". Shown on the card foot (two lines), the finish PR lines, the Progress "Records" card (with dates), the Progress info sheets and the how-to page (runs had kg stats there before: fixed).
- **Training plan:** Firestore `pt/{uid}/plan/current` (+ a copy `plan/v<ver>` per send). Rules: client reads, only admin writes, client/admin may delete (account delete). **Publish the v95 rules.** Shape: `{ name, start 'YYYY-MM-DD', weeks 1–52, note, ver, sentAt, by, days: [7 × { rest, name, note, items: [{ ex, name, muscle, k, sets, tgt, km, pace, note }] }] }`; Mon = index 0. The same week repeats for `weeks` weeks from `start`.
  - Admin (client page → **Training** tab, shown when PT is on or a plan exists): name, start date (default next Monday), weeks, client note; 7 day chips; per day Rest switch, day name, day note, exercises (picker with search + Running chip), sets / target (or rounds / km / pace for runs), note, ↑ ↓ ✕, "Ye din copy karo". "+ Naya plan banao" turns on as many days as the form's days/week. Draft lives on the phone (`arcadm_tp_<uid>`) with a "Draft" badge until **Client ko bhejo** (checks: start date, weeks, at least one workout day, no empty workout day, sets 1–20, km 0.05–100, pace m:ss). "Badlav chhodo", "Draft hatao", "Plan band karo". **AI:** "AI ke liye plan prompt copy karo" (profile + JSON format + rules + exercise list) and "AI ka plan paste karo" (reads the JSON even inside ``` fences; names matched to the list; unmatched ones are shown in amber and become a new exercise on the client's phone).
  - Client: `cloudPT.get()` also reads the plan → `PT.plan`. Workout page card (`planBarHtml`): "Aaj: <day> · Week x/y · Shuru karo", rest day (+ tomorrow), done ✓, or "plan starts <date>". One-time popup when a new plan arrives (`arclog_planseen_<uid>` = sentAt). PT tab plan card (`planCardHtml`): name, Week x/y + bar, dates, coach note, Mon–Sun strip (✓ done, 😴 rest, today ring), the chosen day's exercises with targets, start button (any day can be done now). `planStart(di)` builds the workout: targets in `it.tgt` (shown on the card as "🎯 Coach: …"), coach notes as the exercise note, run km prefilled, `S.active.plan = { d, di, ver }` (a plan workout done today = ✓).
- Tests: `t80` (updated: run sheet, chip order, PRs), `t82` (admin editor + send + AI paste/prompt, client popup, cards, start, done).

### v96: Diet (PT Phase 1, step 3 = A, B, C) + small fixes
- **PT draft sign:** a form / check-in / diet-form draft kept on the phone (`arclog_ptd_<uid>_<kind>`) but not sent shows a yellow "📝 Draft · abhi bheja nahi gaya" line (`ptDraftSign(kind)`) on the PT home card that opens it, the button says "… poora karke bhejo" / "Draft kholo", and the Workout-page PT bar says the draft is not sent. `ptWire` ignores input events after the form was closed (was a console error when leaving with a focused field).
- **Cancel a saved-workout run:** Cancel (or "finish" with nothing ticked) on a workout started from a saved workout still offers to update the saved workout when exercises were added or removed (`planChangeAsk(A)`).
- **Library:** Treadmill Walk, Incline Treadmill Walk, Slow Walk and Sprint moved from Cardio to Running (km + time; photo/steps via `imgName`). "Treadmill Run (minutes)" was a repeat of Running → Treadmill Run: hidden, `to` = that id. One-time data move per account (`runMig`, flag `S.mig96`): their old sets become km + time (minutes × 60 → seconds, meters → km), the repeat's ids in workouts / saved workouts / trash point to Treadmill Run. Ids never change. `ai-guide.txt` lists updated (Cardio 11, Running 17).
- **Diet form (A):** PT tab card "Diet form bharo" after the assessment (sub `diet`, same draft system). Saved to `pt/{uid}/diet/form = { f, at, updatedAt }`; `f` keys: diet (veg|egg|nonveg|vegan), meals 2–6, dayFood (15–800), likes, avoid[] (none|lactose|gluten|nuts|egg|onion_garlic|other) + avoidNote, wake/sleep HH:MM, trainTime, cook (home|self|pg|out), outside (never|w12|w35|daily), budget (low|mid|high), water 0.5–8 L, tea 0–15, supps[] + suppNote, note.
- **Diet plan (B, admin → client → Diet tab):** `pt/{uid}/diet/current` (+ `diet/v<ver>` per send) = `{ name, note, start (first send), ver, sentAt, by, tg: { kcal, p, c, f }, meals: [{ name, time, note, opts: [{ note, items: [{ n, q, u, kcal, p, c, f }] }] }] }` (≤ 8 meals, ≤ 3 options, ≤ 15 foods). Editor: diet form summary, last-7-days ticks strip, targets with "Form se calculate karo" (`dpTargets`: Mifflin-St Jeor × activity from job + days, first goal −20% / +10% / +5%, protein 2 or 1.6 g/kg, fat 25%), meals from presets (count from the diet form), option tabs, Indian food list `FOODS` (~110 foods, per 100 g/ml or per unit, approximate) with search + groups, "+ Apna khana" (custom macros), quantity edits recalc, plan total vs targets, templates (`dtpl/{id}`, admin only), history sheet (versions → "Isse draft banao"), AI prompt (profile + diet form + targets + JSON format + food list) and AI paste (`dpParse`). Draft on the phone `arcadm_dp_<uid>` until **Client ko bhejo** (`dpCheck`).
- **Client diet (C):** PT tab "Aaj ka diet" card (`dietCardHtml`): calories / protein eaten vs target (bars), carbs / fat, coach note, each meal with ✓ tick and "Option x/y · badlo" (swap sheet), week % from Sunday. Workout page bar "Aaj ka diet · 2/5 meals". Ticks per day `pt/{uid}/dlog/{YYYY-MM-DD} = { ver, pick: { meal: option }, done: [meal], n }` + phone copy `arclog_dl_<uid>` (last 21 days read back). Sunday check-in shows the diet % for that week (Mon–Sun) and saves `dietPct, dietDone, dietTot`; admin check-ins and the weekly AI update show it.
- **Rules v96 (publish):** `pt/{uid}/diet/{did}` (admin writes; client writes only `form` via `dfOk`), `pt/{uid}/dlog/{day}` (client writes via `dlOk`, PT on), `dtpl/{id}` admin only, check-in keys + `dietPct/dietDone/dietTot`. Account delete (self + admin) also removes `diet` and `dlog`.
- Tests: `t83` (all of the above). Mock firestore exports `where`, `documentId`.

### v97: small PT fixes
- Assessment report title has the client's name ("<Naam> ki assessment report" / "<Name>'s assessment report", client PT tab and admin PT section) and always starts closed (the newest weekly report still starts open).
- "Mera form" card: goal tags on their own line, then training / level / setup tags on a new line (`.pf-tags.pf-more`).
- Admin Training + Diet editors: the send box (`.tp-send`) is no longer sticky (it covered the middle of the editor); it is a card at the end, and the links under it (Draft hatao, Badlav chhodo, Plan band karo) are full buttons, destructive ones red.
- Tests: `t84`.

### v98: PT Phase 1 E, F, G + privacy + fewer reads
- **E · coach touch**
  - **Welcome message:** `pt/{uid}.welcome = { text, at, by }` (admin writes, ≤1500). The admin writes it on the client page → PT tab ("Welcome message" card, amber until sent); turning PT on opens the sheet with a template (`WEL_DEF`). The client sees it once as a popup (`welcomeCheck()`, seen key `arclog_welseen_<uid>` = `at`; a changed message pops up again) and then on the coach card.
  - **Coach notes on workouts:** `pt/{uid}/cnotes/{workoutId} = { text, at, by }` (admin writes, ≤1000). Admin: client page → Workouts tab, PT clients only: "+ Coach note likho" under each opened workout, 💬 on rows with a note (`CNCACHE`, `cnSheetA`). Client: 💬 chip on the History card, a gold "Abhinav ka note" card on the workout detail page, newest note on the coach card ("Naya" until seen, `arclog_cnseen_<uid>`), "Saare notes" sheet (`cnSheet`).
  - **Coach card** (top of the PT home, `coachCard()`): AV avatar, PT chip, plan end date, newest note or the welcome message, WhatsApp button (`waBtn('coach')`).
- **F · progress proof**
  - **Monthly measurements:** `pt/{uid}/meas/{YYYY-MM}` = `{ weightKg, waistCm` (required) `, chestCm, hipsCm, armCm, thighCm, fatPct` (null when empty) `, note, at, updatedAt }`. Form at PT sub `meas` (`vPTMeas`, same draft system as the other PT forms, draft key per month). Due every month until filled (`measDue()`): card on the PT home and a Workout-page strip after the check-in strip ("Baad me" per day, `arclog_ms_later_<uid>`). PT home card (`measCard`): metric chips, line graph (`lineSvg`), change since the first month (green when it moves the right way: weight toward the target, waist / hips / fat down, chest / arm up), latest month vs the one before. Admin PT tab: table (`msHtml`) and a measurements block in the weekly AI update.
  - **Monthly report card** (`monthCard`, `‹ ›` from the first month with data): consistency ring (workout days / target from the form's days per week), days, sets, kg volume, km, PRs, avg energy and diet % from that month's check-ins, weight / waist change from the measurements (or first → last check-in).
  - **Milestones** (`msDefs`, `msCard`): 15 badges (workouts 1/10/25/50/100, weeks in a row 4/12, 10 PRs, runs 5/10/21.1 km, check-ins 4/12, 3 months measured, target weight). Gold when earned; a toast for new ones (`msCheck`; the first time on a phone it stores the old ones quietly, `arclog_ms_<uid>`).
- **G:** plan end date (`planEndTxt()`) on the coach card. `body.ptg` (PT on, plan running) gives the gold look: profile avatar ring, PT tab icon, PT title, chips / ring / graph in gold, "PT" chip on the profile page.
- **Privacy:** More → "Privacy note" (sub `privacy`, `vPrivacy`, allowed in read-only mode) and a link on the login screen (`#aPriv`, sheet). Text in `privHtml()`; contact = WhatsApp (`waBtn('privacy')`). The login line now says only the user and the coach can see the data (it used to say "no one else").
- **Fewer reads (cloud.js):** workout / run docs carry `_u` (server time of the write); `users/{uid}.ck = { w: [count, hash], r: [count, hash] }` (XOR of FNV id hashes). With a clean phone copy (`arclog_dirty_<uid>` unset; set by `cloudSave`, cleared when all batches commit) and `arclog_sync_<uid>` (newest `_u` seen), `load()` asks only for docs with `_u >= T + 1 ms`, merges, and checks `ck`; any mismatch (another phone deleted / added) → the old full read. A reopen now costs ~2 reads for workouts + runs instead of one per workout. The session safety check runs every 3 min (was 90 s). Admin `loadW` ignores `_u`.
- Account delete (self and admin) also removes `cnotes` and `meas`; `freshStart` clears the sync keys.
- CSS: new class prefixes `cc-`, `cn-`, `ms-`, `mz-`, `mr-`, `mb`, `pvn`, `wel` (`.rc-*`, `.ms-row`, `.pv` were already taken).
- Tests: `t85` (new); `t64` passes again with the rebuilt mock.

### v99: fixes from the v98 live test (real Firebase, test client account)
The whole v98 flow was tested live with a test client: approve + PT, welcome, tour, assessment form, measurements (rules OK), workout, first milestone, coach note from admin → History chip + detail + coach card, privacy page, admin measurements table. Fixed:
- Welcome popup lost behind the tour: `tourStart` closes all sheets, so if the welcome was open its seen key is cleared; `tourEnd` reloads PT (`ptLoad(true)`) and runs `welcomeCheck` (the coach may send it while the client is in the tour).
- PT tab before the form now shows the coach card (plan end, welcome, WhatsApp); its buttons are wired there too.
- Report card target: counts from the day the PT form was sent when that is inside the month (else the 1st), by days, today included (`per * days / 7`). Before, a client who started today saw "target 11".
- Signup text no longer says "free": "Account banao, Abhinav approve karenge…" (+ English in `i18n.js`).
- Escape closes the top sheet (desktop), same as back; sheets with unsaved changes still ask.
- Admin: approve with "PT client bhi banao" opens the welcome sheet (before only the PT switch did). Default welcome uses the client's own name first (`c.name`), not the admin's label. Welcome card pill sits on the right.
- Tests: `t86` (new); full suite t50–t86 passes.

### v100: PT tab split into four sub-pages (Abhinav: "sab single page pr aata hai, bahut congested")
After the form is sent, the PT home has a 4-button bar under "Mera PT" (`#ptTabs`, `data-pts`): **Aaj / Plan / Progress / Reports** (English: Today / Plan / Progress / Reports). Only the chosen page is drawn into `#ptSec` (`ptSecHtml`). The choice is `PTSEC`, kept in localStorage `arclog_ptsec` (not in history: switching sub-pages adds no back step; back from a form returns to the same sub-page).
- **Aaj:** "Aapke kaam" to-do list (`.pt-todo .td-row`): diet form (until sent), this week's check-in (when due), this month's measurements (when due). One compact row each with a small button; "draft save hai" in yellow when a draft exists. No to-do → the normal check-in line ("Agla check-in…" / "✓ ho gaya"). Then "Is hafte" and the coach card.
- **Plan:** training plan card + today's diet card. Empty state explains what comes next.
- **Progress:** body measurements, monthly report card, milestones. Milestones now show "Mil gaye" (earned), "Agle paas wale" (3 closest) and the rest folded under "Baaki milestones (n)".
- **Reports:** Abhinav's reports, check-in history, my assessment form, my diet form (once sent).
- Dots on tabs: Aaj when something is due, Reports when a new report came. Gold active tab for PT clients.
- Links that used to open the PT home now open the right sub-page with `ptGo(sec)`: "Plan dekho" (workout strip / new-plan popup) and the diet bar → Plan.
- Before the form is sent the PT tab is unchanged (hero + coach card + form button).
- Tests: `t87` (new); `t68 t70 t73 t82 t83 t84 t85 t86` now open the right sub-page; full suite t50–t87 passes.

### v101: admin client page sorted, default welcome, weekly training plans, sabzi rule (owner, 20 Dec: "admin me client kholne ke baad bahut congested hai")
- **Admin client page:** main tabs are now Plan · ₹ Paise · PT · Workouts · Details. The PT tab has its own pill bar (`PTSECS`, `.seg2`): **Overview** (`pt`), **Check-ins** (`ci`), **Training** (`tp`), **Diet** (`dt`), **Form** (`pf`). `PAGE.sec` holds the sub-page (old checks like `PAGE.sec === 'tp'` still work); `ptPart(c, body)` draws the bar and the sub-page into `#ptBody`; `ptRe(c)` re-draws the current PT sub-page; the main PT tab returns to the last sub-page (`PTLAST`). Without PT and form only Overview (switch) shows.
  - Overview: PT switch + request, "Kaam baaki" to-do (form missing, this Sunday's check-in missing, latest check-in without report, training plan not sent / ends within 2 days / ended, diet plan not sent; each row jumps to its sub-page), last 7 days, welcome card, AI coach (initial prompt + chat link).
  - Check-ins: "Weekly AI update" button + link to Training, then one card per Sunday (`ciPage`, `.ci2`, newest open): chips in the summary (weight change, days done / target, diet %, pain, report status), sections Body / Training (Mon–Sun) / Diet / Dard / Agla hafta, then the report. Monthly measurements below.
  - Form: assessment grouped Body / Goal aur training / Health / Lifestyle (`formPage`) + the form report.
- **Default welcome:** the client app shows a default message (`welDefTxt()`, same words as admin `WEL_DEF`, English in English mode) when the coach has not written one: `welOf()` returns it with `at` = `ACC.ptAt`, so it pops up once when PT is turned on; a custom message pops up again (newer `at`). Admin: the welcome card always shows the text with a "Default" / "Aapka message" pill and "Badlo"; saving the unchanged default writes nothing; "Default message wapas lagao" clears the custom one. Turning PT on (switch or approve) no longer opens the welcome sheet.
- **Training, one week at a time:** new plans default to 1 week (`tpBlank`, `tpClone`), the AI prompt asks for the first week only (`tpFmt(start)` holds the JSON format + rules + list, shared). Training sub-page starts with "Har hafte ka plan": **Weekly AI update (training) copy karo** (`tpWeekPrompt`: profile, last week's plan per day, what was done in the last 7 days per session with sets, PRs, runs, the latest check-in incl. feel / pain / days available, task = next week from `tpNextStart(cur)` (day after the plan ends, or next Monday), progress / ease / swap rules, same JSON) stamped `aiTpWeekAt`; **Isi plan se agla hafta banao** (draft = current plan, start = next week, 1 week); **AI ka plan paste karo**.
- **Diet:** an option with a sabzi / curry / dal (`dpSide`: FOODS group Sabzi except salad / biryani, curries, dal, rajma, chole, sambar; custom names by regex) must also have roti / chawal / paratha / idli / dosa / chilla / bread or similar (`dpBase`). Amber line under the option (`.dp-warn`) and `dpCheck` blocks the send. The diet AI prompt has the same rule.
- Test harness: `t50.route` sets `arclog_nodefwel` (no default welcome popup) unless the page URL has `?defwel`, like `arclog_notour` / `?tour`. Older admin tests open the Training / Diet sub-pages through the PT tab first.
- Tests: `t88`.

### v102: client PT tab tidy-up (owner, 20 Dec)
- **PT tabs:** `PTSECS` = **Aaj · Workout · Diet · Progress · Reports** (keys `today`, `wk`, `diet`, `prog`, `rep`; an old saved `plan` opens `wk`). Workout = training plan card (or "plan coming" note) + "Mera form" (assessment) at the end. Diet = "Aaj ka diet" (or note) + the diet form card at the end (fill card before it is sent). Reports keeps the report list, check-ins, both forms. `ptGo('wk')` from the workout strip / new-plan popup, `ptGo('diet')` from the diet bar.
- **Welcome popup only in the PT tab** (`welcomeCheck` returns unless `tab === 'pt'` with no sub-page; the Workout tab no longer calls it).
- **PT tour:** `tourStart('pt')` runs the same tour engine with `ptTourSteps()` (steps may carry `pts` = PT sub-page to open). Before the form: intro, form button, coach card, what comes after, done. After the form: intro, tab bar, Aaj to-do, coach card, Workout, Diet, Progress, Reports, Sunday check-in, done. Runs once by itself (`ptTourAuto`, after the welcome popup is closed; seen flag `S.settings.ptTourSeen`; blocked by `arclog_notour` like the app tour) and again from "▶ PT tour dekho" at the bottom of Aaj / the pre-form page and in More (under "App ka tour"). Ending it returns to Aaj.
- **Profile from a PT form:** the header profile button now opens the profile on top of the current page (`goProfile()` pushes a history entry when you are on a sub-page), so back returns to the form (draft kept). Before, it replaced the form's entry and back landed on the PT home.
- **Diet ticks:** a day this phone ticked (`mine` in `arclog_dl_<uid>`) is never replaced by the cloud copy in `dlMerge`; before, a phone clock behind the server could let an older cloud copy undo a fresh tick on the next PT reload.
- **Drafts:** to-do rows with a saved draft get a yellow "📝 Draft · save hai, abhi bheja nahi" line and a yellow edge (`.td-row.has-dr`); the "Draft save hua" toast is now neutral, not red.
- **Diet form card:** diet type tag on its own line, the other tags (meals, workout time, cook, budget) on the next; wider label column (`.pf-wide`) so "Supplements" no longer runs into its value; rows for eating out and routine (wake / sleep, water, tea).
- Tests: `t89` (new); `t82`, `t83`, `t87` open `wk` / `diet`; `t88` checks no popup on the Workout tab.

### v103: own domain (theabhinavarc.com) on top of v102
- User app: https://app.theabhinavarc.com/ (arc-log repo at the root of that host). Admin: https://admin.theabhinavarc.com/ (arc-admin repo). DNS and GitHub/Firebase setup: see section 0. Sections 2 and 5 still name the old github.io addresses; those now redirect.
- `app.js`: `APP_URL` = `https://app.theabhinavarc.com/` (share links, share picture text), "Admin app kholo" → admin.theabhinavarc.com. `ai-guide.txt` links use the new address.
- arc-admin `index.html`: `<base href="https://app.theabhinavarc.com/">` (the admin page still loads `admin.js`, `cloud.js`, `app.js`, `imgs.js` and exercise pictures from the user app; GitHub Pages sends `Access-Control-Allow-Origin: *`, so module scripts and the `app.js` fetch work cross-origin). Manifest and icons use absolute `https://admin.theabhinavarc.com/…` links (a root path would resolve against the base). `window.ADMIN_SW = location.origin + '/sw.js'` (a service worker must be same-origin). `admin.webmanifest`: id / start_url / scope `/`. Admin `sw.js` cache `arcadmin-v2`, also caches files from app.theabhinavarc.com. Login icon in `admin.js` uses `location.origin`.
- Old redirects `arc-log/admin.html` and `arc-log/admin/` → https://admin.theabhinavarc.com/.
- Browser storage is per address: after the move every client logs in once more on the new address (data is in Firestore, nothing lost) and reinstalls the app.
- Tests: `t50.py` route maps app. / admin.theabhinavarc.com to the local copies (with the CORS header); `t52` opens the admin page locally after checking the redirect.

### v104: am/pm everywhere, new default welcome, old links gone, security pass (owner, 20 Dec)
- **12-hour time:** every clock time shows as "7:30 am". Data still stores "HH:MM" (24 h). `t12(s)` formats it (app + admin: diet meal times, wake / sleep in the diet form card and the admin diet form). The three native `<input type="time">` (diet form wake / sleep, History edit start time, admin diet-plan meal time) are replaced by `tp12(attrs, value, label, step)`: hour / minute / am-pm selects plus a hidden input carrying the old id / data attributes; a document-level change handler writes "HH:MM" into it and fires `input` + `change`, so the old form code works unchanged. Labels point at `<id>_h`. CSS `.tp12`; in the user app a `.he-two` holding a picker is one column; admin `.dp-mh` wraps (meal name on its own row). Admin "when" dates use `hour: 'numeric'` (no leading zero). Tests set a picker with `tset(pg, id, 'HH:MM')` from `t50.py` (`t45`, `t83`).
- **Default welcome** (`welDefTxt` in app.js and `WEL_DEF` in admin.js, same Hinglish words; English in `welDefTxt`): a short welcome first, then a list of PT features (forms, training plan, diet plan with ticks, Sunday check-in, monthly measurements, coach notes + reports, report card + milestones), then WhatsApp line.
- **Old links:** no `github.io` address left in code; `ai-guide.txt` uses https://app.theabhinavarc.com/. `designer-annapurna.github.io` removed from Firebase Auth authorized domains (only localhost, app., admin.theabhinavarc.com). The old URLs still redirect to the new ones (GitHub does that).
- **Clickjacking:** both `index.html` files start with a small script that refuses to run inside another site's frame (GitHub Pages cannot send `X-Frame-Options` / CSP headers).
- **Security review (20 Dec):**
  - XSS: `dev/t90.py` fills every free-text field (names, notes, forms, check-ins, measurements, a share doc) with markup that would run if unescaped, then opens every admin list / client section / PT sub-page / sheet button and every client tab, PT sub-page, History detail, a `#r/` share link and a `#w=` link. Result: nothing ran, 35 places checked. `toast`, `ask`, `confirmAcc`, `confirmBox`, `sheet` titles all escape; keep using `esc()` for anything a user typed.
  - Firestore rules: every collection has explicit rules, nothing open by default; clients write only their own docs with field / size checks; admin = verified Google email. Small leftovers (not fixed, low risk): `users/{uid}/**` has no size limit (only the user's own space), any signed-in user can add +1 to a share's `adds` counter.
  - Firebase Auth: email enumeration protection on; password policy is Firebase's default (6+ chars), clients are approved by hand anyway.
  - Cloudflare: DNSSEC switched on (Cloudflare adds the DS record itself). DNS records stay "DNS only".
  - Still to do by the owner: turn on two-factor login on GitHub (Settings → Password and authentication) and on Cloudflare (My Profile → Authentication). Whoever gets into GitHub can change the app's code.
  - The repo is public: `HANDOFF.md`, `cloud.js` and `firestore.rules` show the admin email (needed by the rules / code); that is not a key, but keep it in mind.
- Tests: `t90` (new); `t45`, `t83` use `tset`; full suite passes.

### v105: PT section made simple (owner, 20 Dec: "PT ka UI sab users ko bahut complicated laga, dekhte hi samajh aana chahiye, workout aur diet PT ke main page se direct")
- **PT home** (`vPTHome` → `ptHomeHtml(ptCtx())`), after the form is sent, top to bottom: "Mera PT ✓" + one line "Coach: Abhinav · plan end"; ro notice; **two big buttons** `.ptt-big`: **Workout** (`ptWkLine()`: "Aaj: <day> · N exercises" / rest day / done today / plan coming) and **Diet** (`ptDietLine()`: "Aaj 2/4 meals ✓" / fill the diet form / plan coming); **three small buttons** `.ptt-row`: Progress, Reports (yellow dot = new report), Coach (yellow dot = new coach note); then "Aapke kaam" (same to-do rows as before), "Is hafte" (dots), the next check-in line, and "▶ PT kaise chalta hai, tour dekho".
- **Pages:** every button has `data-pgo=<k>` and opens `go('pt', 'p-' + k)`; `vPT` routes `p-<k>` to `vPTPage(k)` = `backBtn(icon + name)` + `#ptSec` with `ptSecHtml(k, o)` (`wk`: training plan + Mera form; `diet`: Aaj ka diet + diet form card; `prog`: measurements, report card, milestones; `rep`: reports, check-ins, forms; `coach`: `coachCard()`). Back returns to the home (it is a real history entry). One click handler `ptClick` serves home and pages. `PT_PAGES` holds icon + Hinglish + English names. `ptGo(k)` (workout strip, new-plan popup, diet bar) opens the page directly; `PTSEC`, `#ptTabs`, `data-pts` and `arclog_ptsec` are gone.
- **PT tour** steps now all point at the home: Workout aur Diet (`.ptt-big`), Aapke kaam, Progress · Reports · Coach (`.ptt-row`), Sunday check-in. The pre-form "after the form" step describes the new buttons.
- CSS: `.ptt*`, `.pt-sub`, `.pt-wkc` (green Workout, blue Diet; gold title for PT clients as before).
- Tests: `t50.pts(pg, k)` now goes back to the home and clicks `[data-pgo=k]` (`'today'` = the home, `'plan'` → `wk`). `t87` rewritten for the new home (buttons, lines, dots, pages + back, to-do → form → back with draft, keyboard, overflow, English). `t85` opens Coach for the coach card, `t82` opens Workout again after a workout, `t89` reads the new home and tour. Full suite passes.

### v106: PT drafts done right + PT tab remembers where you were (owner, 20 Dec: "tab badal ke wapas aane par PT home pe aa raha hai; draft ka hint sahi nahi; har form me draft system sahi karo: kuch nahi bhara to bharne bolo, kuch bhara aur bheja nahi to draft dikhao")
- **What counts as filled:** `pdSame(a, b)` compares form values with empty text / null / empty list as the same and "84" = 84. `PTD.base` = the form as it opened without a draft (prefilled name, last weight… are base, not input). `ptDirty()` and `ptDraftKeep()` use it, so typing and erasing leaves no draft, and a draft emptied back to the base is deleted.
- **Leaving a form** (back, another tab, profile, any route): `ptLeave()` keeps the draft if something is filled, deletes it if not; neutral toast "📝 Draft save hua…" only when something changed this time, "Draft hata diya: form khaali tha" when an old draft got emptied. The app going to the background (`visibilitychange` hidden / `pagehide`) saves the draft silently, so closing the app mid-form keeps it.
- **Sent or not** (`ptSent(kind)`: form = `ptSubmitted()`, diet = `dfDone()`, meas = `measThis()`, ci = `ptThisCi()`): four states, same words everywhere:
  - not sent, nothing filled → "Bharo" / "X bharo";
  - not sent, draft → yellow line `ptDraftHint` "📝 **Adhoora draft** · bheja nahi gaya · date", yellow "Poora karo" / "Poora karke bhejo";
  - sent → "Edit";
  - sent + unsaved changes → "📝 **Badlav save nahi hue** · abhi purana hi bheja hua hai", button "Badlav poore karo".
  `ptBtnTxt(kind, fill, edit)` gives the button text; `ptDraftSign(kind)` the line on cards (form card, diet form card, check-in done card, measurements card); the to-do rows show the same line under the sub-text (no boxed background any more, CSS `.pdh`, `#view` prefixed so it wins).
- **Inside the form** (`ptDraftNote`): "Adhoora draft…" or "Aapke adhoore badlav…" plus a link "Draft hatao, khaali se shuru karo" / "Badlav hatao, purana wapas lao" (`data-a=ptDropDraft`, asks first, then reopens the form without the draft).
- **PT tab memory:** `keepableSub` no longer excludes PT forms and `tabSubOk('pt', s)` accepts `p-*` pages (after the form) and the four forms, so the bottom bar brings you back to the page / form you left (a form reopens with its draft). The tab click saves the draft first (`askLeavePT`). After a reload, `vPT` shows the loading screen while PT data loads instead of dropping the open form / page.
- Tests: `t91` (new: untouched, typed-then-erased, partly filled, reopen + note, drop draft, sent form edited, page and form kept across tabs, draft kept after the app is hidden + reload). Full suite passes.

## 9. Ideas for later (from the PT discussion)

Suggested in phases (access is done):
- **Done:** access + timer (v61), plans to clients (v95), coach notes (v98), measurements (v98), payments (v86), weekly check-in (v70).
- **Still open:** an inactive-client alert in the admin app, progress photos (only client + admin).
- **Phase 3:** form-check videos, a monthly shareable report, a client challenge with a leaderboard, push reminders.
- **Paid plan:** push notifications on a schedule, blocking before login and heavy video storage need the Blaze plan.

Health data (injuries, measurements, photos) must be visible only to that client and the admin.
