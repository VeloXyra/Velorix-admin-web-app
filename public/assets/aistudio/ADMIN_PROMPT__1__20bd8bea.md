# VeloRix Esports — Master Admin Panel Prompt (`ADMIN_PROMPT.md`)

> Copy and paste this complete prompt when building, updating, or syncing the **VeloRix Admin Panel** so it stays 100% aligned with the **VeloRix Android Client (`com.tournaments.velorix` • `V1-0.0-Dev`)**.

---

## Master Prompt (Copy-Paste Ready)

```text
You are engineering the official VeloRix Esports Admin Panel connected to the same Firebase project (Cloud Firestore + Firebase Realtime Database + Firebase Auth + Cloud Storage) as the native Android player app (`com.tournaments.velorix`, version `V1-0.0-Dev`).

### 1. Core Architecture & Single Source of Truth (SSOT)
- Primary SSOT: Cloud Firestore, mirrored to Firebase Realtime Database for low-latency listeners.
- Every state-changing admin action MUST update `global_app_state/latest` with `{ eventId, eventType, source: "ADMIN_PANEL", tournamentId, affectedUserId, lastUpdatedAt, version }` so all connected Android clients refresh instantaneously via `SyncManager`.
- Enforce strict admin authorization via `system_config.allowedAdminUids` and Firebase Security Rules. Never hardcode API keys or secrets.

### 2. Live Board UI Announcement Banner Manager
The Android Home screen renders a compact, dismissible Board UI Announcement Card (12dp rounded card, leading shield-star icon, title, description, optional full-width CTA button, smooth blur+scale+fade entrance/exit animations, adaptive Light & Dark mode).
- The client NEVER shows placeholder/random text — the banner ONLY appears when an Admin publishes a live announcement.
- Dismissal is tracked client-side by unique `id` (`SharedPreferences`), so ALWAYS generate a brand-new unique `id` whenever publishing a new announcement.
- Support TWO ways for Admins to publish announcements:
  1. **Structured Announcement Banner (`/banners/{bannerId}`):**
     - `id`: string (unique per announcement, e.g. `ann_20261209_01`)
     - `title`: string (concise, max 2 lines)
     - `subtitle`: string (short 1–3 line description)
     - `description`: string (fallback details if `subtitle` is blank)
     - `ctaText`: string (optional full-width secondary button label)
     - `category`: `"ANNOUNCEMENT"` (also accepts `"BROADCAST"`, `"ALERT"`, `"NOTICE"`)
     - `badgeText`: `"ANNOUNCEMENT"`
     - `actionType`: `"TOURNAMENT"` | `"WALLET"` | `"NOTIFICATIONS"` | `"URL"`
     - `targetId`: tournament ID (when `actionType == "TOURNAMENT"`), `https://...` URL (when `actionType == "URL"`), or empty
     - `active`: boolean (`true` to display, `false` to immediately hide across all clients)
     - `order`: number (lower renders first)
  2. **Broadcast Announcement Notification (`/notifications/{notifId}`):**
     - `id`: string (unique)
     - `title`: string
     - `message`: string
     - `type`: `"ANNOUNCEMENT"` (also triggers on `"BROADCAST"`, `"SYSTEM"`, `"UPDATE"`)
     - `tournamentId`: optional string (if set, CTA becomes `"View Match"` and opens that tournament directly; otherwise `"Open Alerts"`)
     - `isRead`: `false`
     - `timestamp`: epoch ms

### 3. Tournament Lifecycle, Live Rosters & Tied-Rank Settlement
- Manage tournaments in `tournaments/{tournamentId}` with states: `DRAFT`, `UPCOMING`, `LOBBY_LOCKED`, `LIVE`, `VERIFICATION`, `COMPLETED`, `CANCELLED`.
- Subscribe live (`onSnapshot`) to `admin_match_rosters/{tournamentId}` and `admin_match_rosters/{tournamentId}/players/{uid}` (plus `tournaments/{tournamentId}/participants/{uid}` and `tournament_registrations/{tournamentId}_{uid}`) so admins select registered players directly without typing names manually.
- Time-Gated Room Credentials (T-15 Rule): Admin sets `roomId` and `roomPass` on `tournaments/{tournamentId}`.
- Settlement & Tied Ranks: Support assigning the exact same rank (`1st`, `2nd`, `3rd`, etc.) to multiple players with `tieBreakMode: "SPLIT_TIED_POOL"`, writing full `standings[]` to `tournament_history/{tournamentId}` and atomically crediting winners' wallets.

### 4. Wallet Escrow, UPI UTR Verification & Tactile Receipt Data
- Manage deposits, entry fees, prize payouts, refunds, and withdrawals in `transactions/{txId}` and user balances in `users/{uid}`.
- Every transaction record MUST include clean fields for the Android app's Tactile Receipt Printer dialog:
  - `id`, `userId`, `amount` (Double), `type` (`DEPOSIT`, `WITHDRAWAL`, `ENTRY_FEE`, `PRIZE`, `REFUND`, `BONUS`), `status` (`COMPLETED`, `PENDING`, `FAILED`, `REJECTED`), `detail` (clear human-readable description including UTR/Tournament ID), `timestamp` (epoch ms).
- Enforce UTR anti-replay checks and atomic balance updates so double-credits are impossible.

### 5. Frictionless 1-Step Onboarding & Player Profile Management
- New players complete a single-step onboarding screen in the Android app (optional 1-tap Skip, Gamertag, optional Free Fire UID, inline Light/Dark/System theme pill, +10 welcome tokens) writing `fullName`, `username`, `inGameName`, `freeFireId`, `ageVerified: true`, `legalConsentAccepted: true`, `legalConsentTimestamp`, and `themeMode` (`"DARK"`, `"LIGHT"`, `"SYSTEM"`) to `users/{uid}`.
- Admin user management must allow viewing/editing these fields, inspecting ban/suspension status, VPN warnings, and reviewing DPDP Act 2023 queues at `/account_deletion_requests/{uid}` and `/data_export_logs/{exportId}`.

### 6. Unified Request Hub & My Tickets
- Monitor and reply in real time to all user submissions across `admin_requests/all`, `support_tickets/{ticketId}` (`VRX-XXXXXX`, statuses `OPEN` → `IN REVIEW` → `RESOLVED`), `reports/{reportId}`, and banner feedback submissions.

### 7. System Config, Maintenance Killswitch, OTA & Client Health
- Control `/system_config`: `isMaintenance`, `maintenanceMessage`, `maintenanceUntil`, `allowedAdminUids`, `upiId`, `upiMerchantName`, `forceUpdate`, `latestVersion`, `apkDownloadUrl`.
- Support OTA live patches (`publishOtaLivePatch`) and real-time situation previews (`AdminSituationTesterSheet`).
- Client UX alignment notes (live in Android `V1-0.0-Dev`):
  - Full Light & Dark mode parity across all screens + dynamic edge-to-edge notch & status bar color/icon syncing.
  - Pure-Compose Liquid Glass interactive switches across Profile, Settings, Liquid Glass Settings, Support, and Admin Tester screens.
  - Smooth ScrollFade indicators on Wallet & Notification lists (real data only).
  - Debounced default-network connectivity monitoring (no false offline banners on cellular/Wi-Fi handoff).

### 8. Official Bottom Navigation Bar Iconography & Brand SVG Vectors (Mandatory Parity)
Use these **exact** custom SVG vectors on the **Admin Panel Bottom Navigation Bar** for all 4 primary tabs — do NOT substitute generic Material/Lucide icons:
- **Home icon** → **Home Dashboard** (overview, live KPIs, announcements, system health)
- **Fire / Flame icon** → **Matches Management** (tournaments, live rosters, room credentials, settlement)
- **Wallet icon** → **Wallet Management** (escrow ledger, UPI UTR verification, deposits, withdrawals, receipts)
- **Profile icon** → **Profile Management** (player profiles, bans/suspensions, DPDP deletion/export queues, admin account)

**Bottom Nav Bar Interaction & Styling Spec (matching the Android Client):**
- Render the **Unfilled (Outline)** SVG when a tab is inactive and the **Filled** SVG when active, using `currentColor` so icons adapt seamlessly to Light & Dark mode.
- Animate the state change between Unfilled and Filled with a smooth **blur-to-unblur crossfade** (`~280ms`, ease-in-out, slight blur peaking at the 50% midpoint with subtle scale morph).
- Display the **tab name label ONLY when that specific page is open/active** (hide labels on inactive tabs).
- On the **Profile Management** bottom nav button, display the user's/admin's **frameless circular profile picture** (no border/ring frame, generously sized) when a profile photo is applied, falling back to the Profile Management SVG below when no photo is set.

#### 1. Home Dashboard — Unfilled (Inactive)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-rule="evenodd" d="M192 379 L192 388 L199 394 L312 394 L319 388 L319 379 L312 373 L199 373 Z M57 177 L47 195 L42 216 L42 401 L44 413 L53 434 L58 441 L77 458 L89 464 L110 469 L401 469 L413 467 L434 458 L441 453 L458 434 L464 422 L469 401 L469 216 L467 204 L462 190 L454 177 L445 167 L295 49 L277 41 L258 38 L234 41 L216 49 L72 162 Z M73 192 L82 182 L230 66 L247 60 L264 60 L281 66 L430 183 L438 192 L444 203 L448 223 L448 393 L446 408 L441 420 L437 426 L420 441 L408 446 L394 448 L117 448 L103 446 L91 441 L85 437 L70 420 L65 408 L63 393 L63 223 L65 209 Z"/>
</svg>

#### 1. Home Dashboard — Filled (Active)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-rule="evenodd" d="M57 169 L47 187 L42 208 L42 401 L44 413 L53 434 L58 441 L77 458 L89 464 L110 469 L401 469 L413 467 L434 458 L441 453 L458 434 L464 422 L469 401 L469 208 L467 196 L462 182 L454 169 L440 155 L297 57 L281 49 L263 45 L241 46 L225 51 L208 61 L75 152 Z M192 380 L199 373 L312 373 L318 378 L319 387 L312 394 L199 394 L193 389 Z"/>
</svg>

#### 2. Matches Management (Fire) — Unfilled (Inactive)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-rule="evenodd" d="M313 0 L305 0 L301 2 L268 31 L241 64 L228 84 L216 107 L204 139 L197 171 L193 204 L192 253 L189 254 L176 248 L159 232 L152 221 L144 203 L137 175 L130 170 L125 170 L112 178 L92 201 L77 231 L68 264 L64 296 L64 339 L71 374 L78 394 L94 424 L117 453 L145 477 L181 497 L217 508 L236 511 L275 511 L294 508 L330 497 L360 481 L389 458 L413 430 L433 394 L444 358 L447 339 L447 301 L443 270 L433 233 L423 209 L409 183 L394 160 L352 103 L339 82 L329 61 L324 46 L320 26 L319 6 Z M270 311 L280 333 L303 366 L313 386 L319 411 L319 433 L315 448 L310 458 L292 478 L278 486 L269 489 L248 490 L233 486 L225 482 L205 464 L196 448 L193 438 L192 407 L198 386 L211 402 L222 408 L238 409 L242 406 L244 402 L245 369 L249 347 L257 328 L267 313 Z M299 32 L307 64 L322 96 L338 121 L389 192 L405 222 L413 241 L423 280 L426 307 L426 333 L420 366 L415 381 L405 402 L397 415 L381 435 L355 458 L326 475 L325 473 L334 458 L340 437 L341 416 L337 390 L332 375 L323 357 L302 327 L293 311 L289 299 L287 282 L281 277 L274 277 L263 285 L251 298 L243 309 L233 328 L225 356 L223 380 L222 381 L216 371 L212 356 L206 351 L200 351 L193 355 L184 365 L178 376 L171 402 L170 429 L173 446 L177 458 L186 473 L185 475 L156 458 L131 436 L114 415 L96 381 L89 358 L85 333 L86 289 L93 252 L106 220 L120 201 L122 203 L130 226 L138 240 L151 256 L165 267 L184 275 L204 277 L210 274 L213 268 L213 231 L217 181 L222 155 L228 135 L243 102 L260 75 L275 56 Z"/>
</svg>

#### 2. Matches Management (Fire) — Filled (Active)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-rule="evenodd" d="M313 0 L305 0 L301 2 L268 31 L241 64 L228 84 L216 107 L204 139 L197 171 L193 204 L192 253 L189 254 L176 248 L159 232 L146 208 L137 175 L130 170 L125 170 L112 178 L101 189 L86 211 L73 243 L67 269 L64 296 L64 339 L67 358 L78 394 L94 424 L117 453 L145 477 L181 497 L217 508 L236 511 L275 511 L294 508 L330 497 L360 481 L389 458 L413 430 L433 394 L444 358 L447 339 L447 301 L443 270 L433 233 L423 209 L409 183 L387 150 L352 103 L339 82 L329 61 L324 46 L320 26 L319 6 Z M270 311 L280 333 L303 366 L313 386 L319 411 L319 433 L315 448 L310 458 L292 478 L272 488 L263 490 L248 490 L233 486 L225 482 L205 464 L196 448 L193 438 L192 407 L198 386 L211 402 L222 408 L238 409 L242 406 L244 402 L245 369 L249 347 L257 328 L267 313 Z"/>
</svg>

#### 3. Wallet Management — Unfilled (Inactive)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-rule="evenodd" d="M54 98 L37 125 L30 145 L27 161 L26 340 L29 362 L36 384 L49 407 L68 427 L81 436 L95 443 L109 448 L129 452 L350 453 L372 450 L397 442 L415 432 L436 413 L450 392 L458 372 L463 347 L463 312 L470 308 L478 300 L484 287 L485 229 L482 218 L478 211 L470 203 L463 199 L462 156 L454 128 L439 102 L419 82 L392 67 L372 61 L350 58 L141 58 L114 62 L91 70 L71 82 Z M377 246 L381 239 L394 229 L449 228 L453 233 L453 278 L449 283 L401 283 L394 281 L387 277 L380 270 L376 262 Z M79 119 L92 107 L110 97 L127 92 L142 90 L350 90 L368 93 L380 97 L399 108 L414 123 L426 145 L431 166 L432 195 L394 196 L377 201 L367 207 L355 219 L348 231 L344 244 L343 259 L345 271 L352 287 L359 296 L370 305 L391 314 L432 316 L430 351 L424 371 L414 388 L399 403 L390 409 L371 417 L349 421 L141 421 L115 416 L98 408 L87 400 L75 387 L65 369 L60 353 L58 338 L58 173 L63 147 L71 130 Z"/>
  <path fill="currentColor" fill-opacity="0.55" d="M133 196 L139 204 L146 207 L281 207 L288 203 L291 198 L293 189 L287 179 L282 176 L146 176 L140 178 L134 185 Z"/>
</svg>

#### 3. Wallet Management — Filled Duotone (Active)
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <path fill="currentColor" fill-opacity="0.55" fill-rule="evenodd" d="M67 108 L58 120 L52 132 L52 135 L50 136 L46 148 L47 150 L44 158 L45 161 L43 164 L42 335 L44 353 L50 375 L61 395 L80 415 L90 422 L94 423 L95 425 L98 425 L107 430 L108 429 L109 431 L110 430 L123 434 L147 437 L357 436 L382 429 L383 430 L392 426 L393 424 L397 423 L414 412 L413 411 L417 409 L426 399 L439 377 L438 376 L443 364 L442 363 L447 340 L447 300 L398 300 L385 296 L370 285 L364 277 L359 264 L359 247 L361 240 L367 229 L380 217 L396 211 L447 211 L447 169 L439 134 L437 133 L433 122 L424 110 L410 96 L392 85 L391 86 L379 80 L357 75 L352 76 L349 74 L143 74 L130 77 L126 76 L115 80 L114 79 L102 83 L94 88 L93 87 Z M132 187 L136 180 L144 175 L282 175 L286 177 L293 185 L294 194 L291 201 L282 208 L144 208 L137 204 L132 196 Z"/>
  <path fill="currentColor" fill-rule="evenodd" d="M466 222 L462 217 L452 212 L396 213 L386 216 L372 226 L363 240 L360 254 L363 271 L369 281 L376 288 L394 297 L448 299 L455 298 L464 292 L469 281 L469 230 Z M134 188 L134 195 L137 201 L142 205 L149 207 L277 207 L285 204 L290 199 L292 194 L290 184 L284 178 L277 176 L149 176 L139 180 Z"/>
</svg>

#### 4. Profile Management — Unfilled (Inactive)
<!-- License: CC Attribution. Made by Saeedworks: https://dribbble.com/saeedworks -->
<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <g id="style=linear">
    <g id="profile">
      <path id="vector" d="M12 11C14.4853 11 16.5 8.98528 16.5 6.5C16.5 4.01472 14.4853 2 12 2C9.51472 2 7.5 4.01472 7.5 6.5C7.5 8.98528 9.51472 11 12 11Z" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path id="rec" d="M5 18.5714C5 16.0467 7.0467 14 9.57143 14H14.4286C16.9533 14 19 16.0467 19 18.5714C19 20.465 17.465 22 15.5714 22H8.42857C6.53502 22 5 20.465 5 18.5714Z" stroke="currentColor" stroke-width="1.5"/>
    </g>
  </g>
</svg>

#### 4. Profile Management — Filled (Active)
<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M12 11C14.4853 11 16.5 8.98528 16.5 6.5C16.5 4.01472 14.4853 2 12 2C9.51472 2 7.5 4.01472 7.5 6.5C7.5 8.98528 9.51472 11 12 11Z" fill="currentColor"/>
  <path d="M5 18.5714C5 16.0467 7.0467 14 9.57143 14H14.4286C16.9533 14 19 16.0467 19 18.5714C19 20.465 17.465 22 15.5714 22H8.42857C6.53502 22 5 20.465 5 18.5714Z" fill="currentColor"/>
</svg>

### 9. Security & Supply Chain Standards
- Keep `.github/dependabot.yml`, `SECURITY.md` (`service.veloxyra@gmail.com`), and `.github/CODEOWNERS` active and enforced on protected branches.
```

---

<sub>Synchronized with **VeloRix Android Client `V1-0.0-Dev`** (`com.tournaments.velorix`) • Maintained by **VX-ANANT**.</sub>
