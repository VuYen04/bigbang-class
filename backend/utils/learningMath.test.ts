import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAveragePercentage,
  calculateCourseProgress,
  escapeRegex,
  isSafeHttpUrl,
  resolveAssignmentStatus,
  slugify,
} from './learningMath';

test('calculateCourseProgress computes percentage over published lessons only', () => {
  assert.equal(calculateCourseProgress([], ['l1', 'l2']), 0);
  assert.equal(calculateCourseProgress(['l1'], ['l1', 'l2', 'l3', 'l4']), 25);
  assert.equal(calculateCourseProgress(['l1', 'l1', 'unpublished'], ['l1', 'l2']), 50);
  assert.equal(calculateCourseProgress(['l1', 'l2'], ['l1', 'l2']), 100);
  assert.equal(calculateCourseProgress(['l1'], []), 0);
});

test('calculateAveragePercentage computes weighted percentage across graded items', () => {
  assert.equal(calculateAveragePercentage([]), 0);
  assert.equal(
    calculateAveragePercentage([
      { score: 90, maxScore: 100, status: 'Graded' },
      { score: 16, maxScore: 20, status: 'Graded' },
      { score: 0, maxScore: 100, status: 'Submitted' },
    ]),
    85,
  );
});

test('resolveAssignmentStatus prioritizes submission state and checks due date', () => {
  const future = new Date('2027-01-10T10:00:00Z');
  const past = new Date('2025-01-10T10:00:00Z');
  const now = new Date('2026-06-01T00:00:00Z');

  assert.equal(resolveAssignmentStatus(future, null, now), 'Not Started');
  assert.equal(resolveAssignmentStatus(past, null, now), 'Late');
  assert.equal(resolveAssignmentStatus(past, { status: 'Graded' }, now), 'Graded');
  assert.equal(resolveAssignmentStatus(future, { status: 'Returned' }, now), 'Returned');
});

test('slugify and escapeRegex handle accents and special characters safely', () => {
  assert.equal(slugify('Lập trình Full-Stack MERN 2026!'), 'lap-trinh-full-stack-mern-2026');
  assert.equal(escapeRegex('a+b*(c)?'), 'a\\+b\\*\\(c\\)\\?');
});

test('isSafeHttpUrl blocks javascript and data URIs while allowing http, https, and relative paths', () => {
  assert.equal(isSafeHttpUrl('https://bigbangclass.edu/lesson'), true);
  assert.equal(isSafeHttpUrl('/uploads/syllabus.pdf'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>'), false);
});
