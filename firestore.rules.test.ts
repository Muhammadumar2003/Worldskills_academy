import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const blueprint = JSON.parse(
  fs.readFileSync(path.resolve(process.cwd(), 'firebase-blueprint.json'), 'utf8')
);
const rules = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');

test('every collection in firebase-blueprint.json has a corresponding match block in rules', () => {
  const expectedCollections = [
    '/users/{userId}',
    '/admins/{userId}',
    '/categories/{categoryId}',
    '/courses/{courseId}',
    '/courses/{courseId}/private/{accessId}',
    '/applications/{applicationId}',
    '/enrollments/{enrollmentId}',
    '/certificates/{certificateId}',
    '/reviews/{reviewId}',
  ];

  for (const col of expectedCollections) {
    assert.ok(blueprint.firestore[col], `Missing blueprint path ${col}`);
  }

  for (const matchName of [
    'match /users/{userId}',
    'match /admins/{userId}',
    'match /categories/{categoryId}',
    'match /courses/{courseId}',
    'match /private/{accessId}',
    'match /applications/{applicationId}',
    'match /enrollments/{enrollmentId}',
    'match /certificates/{certificateId}',
    'match /reviews/{reviewId}',
  ]) {
    assert.ok(rules.includes(matchName), `Missing rules block: ${matchName}`);
  }
});

test('security rules enforce global deny, email_verified, strict key allowlists, and PII isolation', () => {
  assert.ok(rules.includes("rules_version = '2';"));
  assert.ok(rules.includes('match /{document=**} {\n      allow read, write: if false;'));
  assert.ok(rules.includes('request.auth.token.email_verified == true'));
  assert.ok(rules.includes('mahmudovmuhammadumar25@gmail.com'));
  assert.ok(rules.includes('allow list: if isAdmin();'));
  assert.ok(rules.includes("incoming().role == 'student'"));
  assert.ok(rules.includes('incoming().role == existing().role'));
  assert.ok(rules.includes('isEnrolledInCourse(courseId)'));
  assert.ok(rules.includes('resource.data.userId == request.auth.uid || isAdmin()'));
});
