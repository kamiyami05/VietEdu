import { LESSON_BY_ID, QUESTION_BY_ID } from '../data';
import {
  Attempt,
  DifficultyLevel,
  ParentAssignment,
  StudentProgress,
  SubjectId,
} from '../types/curriculum';

export const STORAGE_KEY = 'vuon_tri_thuc_lop3_v1';
export const CURRENT_SCHEMA_VERSION = 1;

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function createInitialProgress(): StudentProgress {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    studentNickname: 'Bạn nhỏ lớp 3',
    avatarColor: '#2563EB',
    xp: 0,
    streakDays: 0,
    lastStudyDate: null,
    completedLessonIds: [],
    viewedLessonIds: [],
    practicedUnitIds: [],
    attemptedDifficultiesByLesson: {},
    attempts: [],
    wrongCountByQuestionId: {},
    masteredSimilarIds: [],
    studySecondsByDate: {},
    dailyQuestsCompletedByDate: {},
    parentAssignments: [],
    earnedBadgeIds: [],
    uiSettings: {
      largeText: false,
      soundEffects: true,
    },
  };
}

export function normalizeProgressData(parsed: Partial<StudentProgress> | null | undefined): StudentProgress {
  const base = createInitialProgress();
  if (!parsed || typeof parsed !== 'object') {
    return base;
  }
  return {
    ...base,
    ...parsed,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
    viewedLessonIds: Array.isArray(parsed.viewedLessonIds) ? parsed.viewedLessonIds : [],
    practicedUnitIds: Array.isArray(parsed.practicedUnitIds) ? parsed.practicedUnitIds : [],
    attemptedDifficultiesByLesson:
      parsed.attemptedDifficultiesByLesson && typeof parsed.attemptedDifficultiesByLesson === 'object'
        ? parsed.attemptedDifficultiesByLesson
        : {},
    attempts: Array.isArray(parsed.attempts) ? parsed.attempts : [],
    wrongCountByQuestionId:
      parsed.wrongCountByQuestionId && typeof parsed.wrongCountByQuestionId === 'object'
        ? parsed.wrongCountByQuestionId
        : {},
    masteredSimilarIds: Array.isArray(parsed.masteredSimilarIds) ? parsed.masteredSimilarIds : [],
    studySecondsByDate:
      parsed.studySecondsByDate && typeof parsed.studySecondsByDate === 'object'
        ? parsed.studySecondsByDate
        : {},
    dailyQuestsCompletedByDate:
      parsed.dailyQuestsCompletedByDate && typeof parsed.dailyQuestsCompletedByDate === 'object'
        ? parsed.dailyQuestsCompletedByDate
        : {},
    parentAssignments: Array.isArray(parsed.parentAssignments) ? parsed.parentAssignments : [],
    earnedBadgeIds: Array.isArray(parsed.earnedBadgeIds) ? parsed.earnedBadgeIds : [],
    uiSettings: {
      ...base.uiSettings,
      ...(parsed.uiSettings ?? {}),
    },
  };
}

export function loadProgress(): StudentProgress {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialProgress();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<StudentProgress>;
    return normalizeProgressData(parsed);
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: StudentProgress): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function touchStudyStreak(progress: StudentProgress, dateKey: string = getLocalDateKey()): StudentProgress {
  if (progress.lastStudyDate === dateKey) {
    return progress;
  }
  const yesterday = getPreviousDateKey(dateKey);
  const nextStreak = progress.lastStudyDate === yesterday ? progress.streakDays + 1 : 1;
  return {
    ...progress,
    streakDays: nextStreak,
    lastStudyDate: dateKey,
  };
}

export function evaluateBadges(progress: StudentProgress): string[] {
  const earned = new Set<string>(progress.earnedBadgeIds);

  if (progress.completedLessonIds.length >= 1) earned.add('first-lesson');
  if (progress.attempts.length >= 1) earned.add('first-practice');
  if (progress.masteredSimilarIds.length >= 1) earned.add('mistake-fixer');
  if (progress.streakDays >= 3) earned.add('streak-3');
  if (progress.streakDays >= 7) earned.add('streak-7');

  const subjectsPracticed = new Set(progress.attempts.map((a) => a.subjectId));
  if (
    subjectsPracticed.has('toan') &&
    subjectsPracticed.has('tieng-viet') &&
    subjectsPracticed.has('tieng-anh')
  ) {
    earned.add('core-explorer');
  }

  const highQualityPractices = new Set(
    progress.attempts
      .filter((a) => a.percentage >= 80 && a.totalCount >= 3)
      .map((a) => a.lessonId ?? a.id)
  );
  if (highQualityPractices.size >= 3) {
    earned.add('steady-mastery');
  }

  const hasPeriodicTest = progress.attempts.some((a) =>
    ['diagnostic', 'comprehensive', 'midterm', 'final', 'custom-test', 'topic-quiz'].includes(a.mode)
  );
  if (hasPeriodicTest) {
    earned.add('test-finisher');
  }

  return Array.from(earned);
}

function updateDailyQuests(progress: StudentProgress, dateKey: string): StudentProgress {
  const existing = new Set<string>(progress.dailyQuestsCompletedByDate[dateKey] ?? []);

  // Quest 1: View or complete at least 1 lesson today (tracked when lesson completed today or viewed)
  const todayAttempts = progress.attempts.filter(
    (a) => getLocalDateKey(new Date(a.completedAt)) === dateKey
  );
  if (progress.completedLessonIds.length > 0 && todayAttempts.length >= 0 && progress.lastStudyDate === dateKey) {
    // Only mark lesson quest when explicitly completed via completeLesson (handled there)
  }
  if (todayAttempts.some((a) => a.percentage >= 70 || a.correctCount >= 1)) {
    existing.add('daily-practice');
  }

  return {
    ...progress,
    dailyQuestsCompletedByDate: {
      ...progress.dailyQuestsCompletedByDate,
      [dateKey]: Array.from(existing),
    },
  };
}

export function applyLessonViewed(progress: StudentProgress, lessonId: string): StudentProgress {
  const viewed = progress.viewedLessonIds.includes(lessonId)
    ? progress.viewedLessonIds
    : [...progress.viewedLessonIds, lessonId];
  return {
    ...progress,
    viewedLessonIds: viewed,
  };
}

export function applyLessonCompleted(progress: StudentProgress, lessonId: string): StudentProgress {
  const dateKey = getLocalDateKey();
  const alreadyCompleted = progress.completedLessonIds.includes(lessonId);
  const completedLessonIds = alreadyCompleted
    ? progress.completedLessonIds
    : [...progress.completedLessonIds, lessonId];
  const viewedLessonIds = progress.viewedLessonIds.includes(lessonId)
    ? progress.viewedLessonIds
    : [...progress.viewedLessonIds, lessonId];

  const xpGain = alreadyCompleted ? 0 : 20;
  const todayQuests = new Set<string>(progress.dailyQuestsCompletedByDate[dateKey] ?? []);
  todayQuests.add('daily-lesson');

  let updated: StudentProgress = {
    ...touchStudyStreak(progress, dateKey),
    completedLessonIds,
    viewedLessonIds,
    xp: progress.xp + xpGain,
    dailyQuestsCompletedByDate: {
      ...progress.dailyQuestsCompletedByDate,
      [dateKey]: Array.from(todayQuests),
    },
  };

  updated = {
    ...updated,
    earnedBadgeIds: evaluateBadges(updated),
  };

  return updated;
}

export function applyAttemptRecorded(progress: StudentProgress, attempt: Attempt): StudentProgress {
  // Idempotency guard: prevent duplicate submission of the exact same attempt ID
  if (progress.attempts.some((a) => a.id === attempt.id)) {
    return progress;
  }
  const dateKey = getLocalDateKey(new Date(attempt.completedAt));

  // Update wrong question counts: increment wrong, decrement if answered correctly in retry/review
  const wrongCounts = { ...progress.wrongCountByQuestionId };
  for (const ans of attempt.answers) {
    if (!ans.isCorrect) {
      wrongCounts[ans.questionId] = (wrongCounts[ans.questionId] ?? 0) + 1;
    } else if (wrongCounts[ans.questionId]) {
      const next = wrongCounts[ans.questionId] - 1;
      if (next <= 0) {
        delete wrongCounts[ans.questionId];
      } else {
        wrongCounts[ans.questionId] = next;
      }
    }
  }

  // Unlock next difficulty gently whenever student completes an attempt on that difficulty
  const attemptedDiffs = { ...progress.attemptedDifficultiesByLesson };
  if (attempt.lessonId) {
    const existingDiffs = new Set<DifficultyLevel>(attemptedDiffs[attempt.lessonId] ?? []);
    if (attempt.difficultyFilter && attempt.difficultyFilter !== 'all') {
      existingDiffs.add(attempt.difficultyFilter);
    } else {
      existingDiffs.add('nhan-biet');
      for (const qId of attempt.questionIds) {
        const q = QUESTION_BY_ID[qId];
        if (q) existingDiffs.add(q.difficulty);
      }
    }
    attemptedDiffs[attempt.lessonId] = Array.from(existingDiffs);
  }

  // Collect practiced units accurately from lesson/questions
  const practicedUnitSet = new Set<string>(progress.practicedUnitIds ?? []);
  if (attempt.lessonId && LESSON_BY_ID[attempt.lessonId]) {
    practicedUnitSet.add(LESSON_BY_ID[attempt.lessonId].unitId);
  }
  for (const qId of attempt.questionIds) {
    const q = QUESTION_BY_ID[qId];
    if (q) practicedUnitSet.add(q.unitId);
  }

  // Mark matching parent assignments complete if student finished practice on that lesson
  const parentAssignments = progress.parentAssignments.map((task) => {
    if (!task.completed && attempt.lessonId && task.lessonId === attempt.lessonId) {
      return { ...task, completed: true, completedAt: attempt.completedAt };
    }
    return task;
  });

  // Also add attempt duration to studySecondsByDate if not already counted via live timer
  const prevSec = progress.studySecondsByDate[dateKey] ?? 0;
  const addedDuration = Math.min(3600, Math.max(5, attempt.durationSeconds));

  let updated: StudentProgress = {
    ...touchStudyStreak(progress, dateKey),
    attempts: [attempt, ...progress.attempts].slice(0, 100),
    xp: progress.xp + attempt.xpEarned,
    wrongCountByQuestionId: wrongCounts,
    practicedUnitIds: Array.from(practicedUnitSet),
    attemptedDifficultiesByLesson: attemptedDiffs,
    parentAssignments,
    studySecondsByDate: {
      ...progress.studySecondsByDate,
      [dateKey]: prevSec + addedDuration,
    },
  };

  updated = updateDailyQuests(updated, dateKey);
  updated = {
    ...updated,
    earnedBadgeIds: evaluateBadges(updated),
  };

  return updated;
}

export function applySimilarMastered(
  progress: StudentProgress,
  originalQuestionId: string
): StudentProgress {
  const dateKey = getLocalDateKey();
  const alreadyMastered = progress.masteredSimilarIds.includes(originalQuestionId);
  const masteredSimilarIds = alreadyMastered
    ? progress.masteredSimilarIds
    : [...progress.masteredSimilarIds, originalQuestionId];

  const wrongCounts = { ...progress.wrongCountByQuestionId };
  if (wrongCounts[originalQuestionId]) {
    if (wrongCounts[originalQuestionId] <= 1) {
      delete wrongCounts[originalQuestionId];
    } else {
      wrongCounts[originalQuestionId] -= 1;
    }
  }

  const todayQuests = new Set<string>(progress.dailyQuestsCompletedByDate[dateKey] ?? []);
  todayQuests.add('daily-fix-mistake');

  let updated: StudentProgress = {
    ...touchStudyStreak(progress, dateKey),
    masteredSimilarIds,
    wrongCountByQuestionId: wrongCounts,
    xp: progress.xp + (alreadyMastered ? 0 : 10),
    dailyQuestsCompletedByDate: {
      ...progress.dailyQuestsCompletedByDate,
      [dateKey]: Array.from(todayQuests),
    },
  };
  updated = {
    ...updated,
    earnedBadgeIds: evaluateBadges(updated),
  };
  return updated;
}

export function applyAddParentAssignment(
  progress: StudentProgress,
  subjectId: SubjectId,
  lessonId: string,
  note: string
): StudentProgress {
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) return progress;

  const newTask: ParentAssignment = {
    id: `task-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    subjectId,
    lessonId,
    lessonTitle: lesson.title,
    note: note.trim() || `Ôn lại bài: ${lesson.title}`,
    createdAt: new Date().toISOString(),
    completed: false,
  };

  return {
    ...progress,
    parentAssignments: [newTask, ...progress.parentAssignments],
  };
}

export function getUnlockedDifficultiesForLesson(
  progress: StudentProgress,
  lessonId: string
): DifficultyLevel[] {
  const attempted = new Set(progress.attemptedDifficultiesByLesson[lessonId] ?? []);
  const unlocked: DifficultyLevel[] = ['nhan-biet'];
  // Gentle, non-punitive unlocking: practicing a tier unlocks the next tier
  if (attempted.has('nhan-biet')) unlocked.push('thong-hieu');
  if (attempted.has('thong-hieu')) unlocked.push('van-dung');
  if (attempted.has('van-dung')) unlocked.push('thu-thach');
  return unlocked;
}
