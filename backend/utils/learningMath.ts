export type DerivedAssignmentStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Submitted'
  | 'Late'
  | 'Graded'
  | 'Returned';

export function calculateCourseProgress(
  completedLessonIds: string[],
  publishedLessonIds: string[],
): number {
  if (publishedLessonIds.length === 0) return 0;
  const publishedSet = new Set(publishedLessonIds.map(String));
  const uniqueCompleted = new Set(
    completedLessonIds.map(String).filter((id) => publishedSet.has(id)),
  );
  return Math.min(100, Math.round((uniqueCompleted.size / publishedSet.size) * 100));
}

export interface GradeEntry {
  score?: number | null;
  maxScore: number;
  status: string;
}

export function calculateAveragePercentage(entries: GradeEntry[]): number {
  const graded = entries.filter(
    (item) =>
      item.status === 'Graded' &&
      typeof item.score === 'number' &&
      Number.isFinite(item.score) &&
      item.maxScore > 0,
  );
  if (graded.length === 0) return 0;
  const sumPct = graded.reduce(
    (acc, item) => acc + ((item.score ?? 0) / item.maxScore) * 100,
    0,
  );
  return Math.round(sumPct / graded.length);
}

export function resolveAssignmentStatus(
  dueDate: Date | string,
  submission?: { status: string } | null,
  now: Date = new Date(),
): DerivedAssignmentStatus {
  if (submission) {
    if (
      submission.status === 'Graded' ||
      submission.status === 'Returned' ||
      submission.status === 'Late' ||
      submission.status === 'Submitted'
    ) {
      return submission.status;
    }
  }
  const due = new Date(dueDate);
  if (!Number.isNaN(due.getTime()) && now.getTime() > due.getTime()) {
    return 'Late';
  }
  return 'Not Started';
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
