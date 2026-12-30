# Eduko AI Firestore Security Specification

## 1. Data Invariants
1. User preferences (`/users/{userId}/preferences/{prefId}`) belong exclusively to `userId` and must carry `ownerId == request.auth.uid` with `email_verified == true`.
2. Saved moments (`/users/{userId}/savedMoments/{momentId}`) belong exclusively to `userId`, require non-empty bounded strings (`title <= 140`, `content <= 4000`), and enforce server timestamp integrity (`createdAt == request.time`).
3. Every document write uses strict key allowlisting (`hasAll` + `hasOnly`) and immutable `ownerId`/`createdAt` enforcement.
4. No unauthenticated reads, blanket list queries, or cross-user access are permitted anywhere.

## 2. Dirty Dozen Attack Payloads
1. Unauthenticated read on `/users/u1/preferences/default` -> `PERMISSION_DENIED`.
2. Cross-user read by `u2` on `/users/u1/preferences/default` -> `PERMISSION_DENIED`.
3. Spoofed `ownerId` (`u1`) written by `u2` under `/users/u2/preferences/default` -> `PERMISSION_DENIED`.
4. Unverified email (`email_verified: false`) writing preferences -> `PERMISSION_DENIED`.
5. Shadow field injection (`{ ..., isAdmin: true }`) on preference create -> `PERMISSION_DENIED`.
6. Client-forged past `createdAt` timestamp instead of `request.time` -> `PERMISSION_DENIED`.
7. Out-of-bounds `speechRate: 99` on preference create -> `PERMISSION_DENIED`.
8. Oversized document ID (`> 128` chars) or invalid ID characters (`../bad`) -> `PERMISSION_DENIED`.
9. Oversized `content` string (`> 4000` chars) on savedMoment create -> `PERMISSION_DENIED`.
10. Immutable `ownerId` mutation during preference update -> `PERMISSION_DENIED`.
11. Immutable `createdAt` mutation during preference update -> `PERMISSION_DENIED`.
12. Invalid `personalityId` enum value (`"hacker-bot"`) -> `PERMISSION_DENIED`.
