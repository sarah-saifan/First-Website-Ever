# Security Specification — Final Quiz & Teacher Panel

## Data Invariants
1. **One Attempt Per University ID**: `/finalQuizSubmissions/{universityId}` uses the normalized uppercase university ID as its document ID. Only `create` is allowed; `update` and `delete` are denied unconditionally, preventing overwrites of a student's first submitted result.
2. **Strict PII Isolation (Split Collection)**: `/finalQuizPublic/{publicEntryId}` strictly forbids `universityId` and any contact fields. Only verified Teacher/Admin accounts (`isAdmin()`) may read (`get` or `list`) `/finalQuizSubmissions`.
3. **Atomic Pairing**: Creating `/finalQuizSubmissions/{universityId}` requires `existsAfter()` on the paired `/finalQuizPublic/{publicEntryId}` with matching `score`, `maxScore`, and `percentage`.
4. **Temporal & Schema Integrity**: `submittedAt` must equal `request.time`. All strings and numeric fields are bounded and strictly allowlisted with `hasAll` + `hasOnly`.

## Adversarial Test Payloads ("Dirty Dozen")
1. **Duplicate University ID overwrite (`update`)**: Attempt to overwrite `/finalQuizSubmissions/U2025001` with a higher score → **DENIED** (`allow update: if false`).
2. **Delete attempt (`delete`)**: Attempt to delete `/finalQuizSubmissions/U2025001` → **DENIED** (`allow delete: if false`).
3. **Unauthorized PII read (`list`)**: Non-admin queries `collection('finalQuizSubmissions')` → **DENIED** (`isAdmin()` required).
4. **Unverified admin email spoof**: Token claims `email: 'nobody0901010@gmail.com'` with `email_verified: false` → **DENIED** (`email_verified == true` required).
5. **University ID leak into public leaderboard**: Create `/finalQuizPublic/pub_12345678` containing `universityId: 'U2025001'` → **DENIED** (`hasOnly` rejects extra key).
6. **Ghost/shadow field injection**: Create `/finalQuizSubmissions/U2025002` with `isVerified: true` → **DENIED** (`hasOnly` rejects extra key).
7. **Mismatched document ID poisoning**: Create `/finalQuizSubmissions/U2025003` with `data.universityId: 'U2025999'` → **DENIED**.
8. **Score overflow**: Create submission with `score: 999, maxScore: 10` → **DENIED** (`score <= maxScore`).
9. **Invalid negative completion time**: Create submission with `completionSeconds: -5` → **DENIED** (`>= 1`).
10. **Forged client timestamp**: Create submission with client-supplied past timestamp instead of `request.time` → **DENIED**.
11. **Orphaned private submission (no public entry)**: Create `/finalQuizSubmissions/U2025004` without writing paired `/finalQuizPublic/{publicEntryId}` in the same batch → **DENIED** (`existsAfter` fails).
12. **Self-assigned admin escalation**: Attempt to create `/admins/{uid}` with `{ role: 'admin' }` → **DENIED** (`allow write: if false`).
