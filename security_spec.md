# Velorix Admin Security Specification

## 1. Data Invariants
1. **Admin RBAC Isolation**: Only verified admins (present in `admins/{uid}` or bootstrapped super-admin email `service.veloxyra@gmail.com` with `email_verified == true`) can mutate `global_app_state`, `system_config`, `banners`, `notifications`, `tournaments`, `tournament_history`, or approve/reject `transactions` and `account_deletion_requests`.
2. **Self-Role Escalation Block**: Non-admin users cannot create or update `admins/{uid}` or write `walletBalance`, `status`, or `role` fields on their own `users/{uid}` document.
3. **PII & Wallet Protection**: User documents (`users/{uid}`) and `transactions/{txId}` are readable only by the document owner (`uid == request.auth.uid`) or an authorized Admin. No blanket `isSignedIn()` reads exist.
4. **Immutable Terminal Ledger & Tournament History**: Once a `transactions/{txId}` reaches `COMPLETED` or `REJECTED`, non-admins cannot alter it. `tournament_history/{tournamentId}` can only be written by an Admin.
5. **Path & Payload Bounds**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string/array field enforces strict `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Admin Email Spoof**: Request with `email == "service.veloxyra@gmail.com"` and `email_verified == false` attempting to write `system_config/global` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection on Banner**: Admin or user sends `{ id: "b1", title: "Test", ..., isSystemOverride: true }` -> rejected by `hasOnly(...)`.
3. **Self-Assigned Admin Role**: Player writes `admins/{theirUid}` with `{ role: "SUPER_ADMIN" }` -> `PERMISSION_DENIED`.
4. **Wallet Balance Tampering**: Player updates `users/{theirUid}` with `affectedKeys: ["walletBalance"]` -> `PERMISSION_DENIED`.
5. **Cross-User Transaction Read**: Player A tries `get(/transactions/tx_player_b)` -> `PERMISSION_DENIED`.
6. **Cross-User List Scraping**: Player A executes `list` on `transactions` without `where("userId", "==", uid)` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating a tournament with a 200-char or invalid-char document ID (`../etc/passwd`) -> rejected by `isValidId()`.
8. **Oversized String DoS**: Sending a 50,000-character `detail` string in `transactions` -> rejected by `.size() <= 280`.
9. **Terminal Transaction Tampering**: Updating a `COMPLETED` transaction back to `PENDING` -> `PERMISSION_DENIED`.
10. **Orphaned Chat Message**: Sending a chat message under a non-existent `support_tickets/{ticketId}` -> rejected by `exists()` parent gate.
11. **Chat Impersonation**: Player sends a message in `support_tickets/{id}/messages` with `senderRole: "ADMIN"` -> `PERMISSION_DENIED`.
12. **Unbounded Array Injection**: Sending 500 items in `standings` or `allowedAdminUids` -> rejected by `.size() <= 100`.
13. **Device Fingerprint Tampering**: Unprivileged user or non-bootstrap admin attempts to self-create or mutate `admin_devices/{id}` to `status: "TRUSTED"` or rewrite `visitorId` -> rejected by `isBootstrappedAdmin()` / immutable `visitorId` guard.
