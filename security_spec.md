# Security Specification & Invariants — WorldSkills Academy

## 1. Data Invariants
1. **Strict Identity & Role Protection**: A user document `/users/{userId}` can only be created by the verified owner (`request.auth.uid == userId`, `email_verified == true`), MUST have `role == 'student'`, and users cannot elevate their own `role` or `uid` on update.
2. **PII Isolation**: User profiles contain PII (`phone`, `email`, `birthYear`, `organization`). Only the profile owner (`request.auth.uid == userId`) or an Admin can `get` a user profile; only Admins can `list` `/users`.
3. **Private Course Materials Isolation**: `/courses/{courseId}/private/{accessId}` holds private Telegram invite links and course materials. Only Admins or students with an active enrollment doc `/enrollments/{uid}_{courseId}` may read it.
4. **Application Integrity**: An application `/applications/{applicationId}` can only be created by a verified student with `userId == request.auth.uid`, `status == 'pending'`, `submittedAt == request.time`, and an existing `courseId`. Only Admins can transition `status` (`approved` / `rejected`).
5. **Enrollment Integrity**: Only Admins can create, update, or delete `/enrollments/{enrollmentId}` (`{userId}_{courseId}`).
6. **Certificate Integrity**: Only Admins can upload, edit, or delete `/certificates/{certificateId}`, and `userId`/`courseId` must reference existing documents. Students can only read certificates where `resource.data.userId == request.auth.uid`.
7. **Review Ownership**: Reviews can only be created by verified users with `userId == request.auth.uid`, `createdAt == request.time`, and bounded `rating` (`1..5`) + `comment` (`5..800` chars). Only the author or Admin can delete/modify a review.

## 2. "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write**: Creating `/applications/app1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Unverified Email Write**: Creating `/users/u1` with `email_verified == false` -> `PERMISSION_DENIED`.
3. **Self-Privilege Escalation (Create)**: Creating `/users/u1` with `role: 'admin'` -> `PERMISSION_DENIED`.
4. **Self-Privilege Escalation (Update)**: Updating `/users/u1` changing `role` from `'student'` to `'admin'` -> `PERMISSION_DENIED`.
5. **Shadow / Ghost Field Injection**: Creating `/users/u1` with extra `isAdmin: true` field -> `PERMISSION_DENIED` (`hasOnly` check).
6. **PII Cross-User Read**: Student `u2` reading `/users/u1` -> `PERMISSION_DENIED`.
7. **Unbounded PII List**: Student `u1` querying `/users` collection -> `PERMISSION_DENIED`.
8. **Application Spoofing**: Student `u1` creating `/applications/a1` with `userId: 'u2'` or `status: 'approved'` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating `/reviews/r1` with backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
10. **Enrollment Bypass**: Student `u1` creating `/enrollments/u1_c1` directly -> `PERMISSION_DENIED`.
11. **Private Material Leak**: Unenrolled student `u2` reading `/courses/c1/private/access` -> `PERMISSION_DENIED`.
12. **Certificate Forgery / Oversized ID**: Student `u1` creating `/certificates/c1` or injecting >128 char document ID -> `PERMISSION_DENIED`.
