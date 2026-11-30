import { describe, expect, it } from 'vitest';
import { ALL_QUESTIONS, LESSON_BY_ID } from '../data';
import {
  evaluateAnswer,
  evaluateWritingRubric,
  formatCorrectAnswer,
  formatUserAnswer,
  gradeAnswers,
} from '../engine/grading';
import {
  getDailyQuestsStatus,
  getPracticedTopicsSummary,
  getSubjectMasteryStats,
  getWeakTopics,
  getWeeklyStudyChartData,
} from '../engine/recommendations';
import { parseHashRoute } from '../engine/router';
import { generateSimilarQuestion } from '../engine/similarQuestions';
import {
  STORAGE_KEY,
  applyAddParentAssignment,
  applyAttemptRecorded,
  applyLessonCompleted,
  applySimilarMastered,
  createInitialProgress,
  getLocalDateKey,
  getUnlockedDifficultiesForLesson,
  loadProgress,
  saveProgress,
} from '../engine/storage';
import { buildPeriodicTest, buildTopicMiniQuiz } from '../engine/testBuilder';
import { Attempt } from '../types/curriculum';

describe('Grading Engine', () => {
  it('normalizes whitespace and digit grouping for fill-blank answers', () => {
    const q = ALL_QUESTIONS.find((item) => item.id === 'toan-q53')!;
    expect(evaluateAnswer(q, '27300')).toBe(true);
    expect(evaluateAnswer(q, '27 300')).toBe(true);
    expect(evaluateAnswer(q, '27 300 kg')).toBe(true);
    expect(evaluateAnswer(q, '27000')).toBe(false);
  });

  it('grades matching and ordering questions properly', () => {
    const matchingQ = ALL_QUESTIONS.find((item) => item.type === 'matching')!;
    const correctMap = Object.fromEntries(matchingQ.matchingPairs!.map((p) => [p.id, p.right]));
    expect(evaluateAnswer(matchingQ, correctMap)).toBe(true);
    expect(evaluateAnswer(matchingQ, {})).toBe(false);
    expect(formatCorrectAnswer(matchingQ)).toContain('→');

    const orderingQ = ALL_QUESTIONS.find((item) => item.type === 'ordering')!;
    expect(evaluateAnswer(orderingQ, orderingQ.correctAnswer)).toBe(true);
    expect(evaluateAnswer(orderingQ, orderingQ.orderingItems)).toBe(false);
    expect(formatUserAnswer(orderingQ, undefined)).toBe('Chưa trả lời');
  });

  it('computes accurate percentage and wrongQuestionIds in gradeAnswers', () => {
    const qs = ALL_QUESTIONS.slice(0, 4);
    const answerMap: Record<string, string | string[] | Record<string, string>> = {
      [qs[0].id]: qs[0].correctAnswer,
      [qs[1].id]: qs[1].correctAnswer,
      [qs[2].id]: 'wrong-answer-xyz',
      [qs[3].id]: 'wrong-answer-xyz',
    };
    const res = gradeAnswers(qs, answerMap);
    expect(res.correctCount).toBe(2);
    expect(res.totalCount).toBe(4);
    expect(res.percentage).toBe(50);
    expect(res.wrongQuestionIds).toEqual([qs[2].id, qs[3].id]);
  });

  it('grades writing prompts by 4 rubric criteria rather than exact sample string match', () => {
    const writingQ = ALL_QUESTIONS.find((q) => q.id === 'tv-q87')!;
    const customStudentParagraph =
      'Sáng chủ nhật em giúp mẹ quét sạch sân trước và tưới mấy chậu cây xanh. Sau đó em tự xếp sách vở gọn gàng trên bàn học. Mẹ khen em rất ngoan nên em cảm thấy thật vui.';
    const evalGood = evaluateWritingRubric(writingQ, customStudentParagraph);
    expect(evalGood.isPassed).toBe(true);
    expect(evalGood.passedCount).toBeGreaterThanOrEqual(3);
    expect(evaluateAnswer(writingQ, customStudentParagraph)).toBe(true);

    const evalTooShort = evaluateWritingRubric(writingQ, 'em giúp mẹ vui');
    expect(evalTooShort.isPassed).toBe(false);
    expect(evalTooShort.criteria.some((c) => !c.passed)).toBe(true);
    expect(evaluateAnswer(writingQ, 'em giúp mẹ vui')).toBe(false);
  });
});

describe('Similar Question Generator', () => {
  it('respects 4-digit range on Unit 9 add/sub templates', () => {
    const add4 = ALL_QUESTIONS.find((q) => q.id === 'toan-q49')!;
    const simAdd = generateSimilarQuestion(add4);
    expect(Number(simAdd.correctAnswer)).toBeGreaterThan(2000);

    const sub4 = ALL_QUESTIONS.find((q) => q.id === 'toan-q50')!;
    const simSub = generateSimilarQuestion(sub4);
    expect(Number(simSub.correctAnswer)).toBeGreaterThanOrEqual(1000);
    expect(evaluateAnswer(simSub, simSub.correctAnswer)).toBe(true);
  });

  it('cycles through distinct fallback questions when excludeBaseIds is tracked', () => {
    const englishQ = ALL_QUESTIONS.find((q) => q.id === 'ta-q1')!;
    const seen = new Set<string>([englishQ.id]);
    const sim1 = generateSimilarQuestion(englishQ, seen);
    const base1 = sim1.id.split('__sim_')[0];
    seen.add(base1);
    const sim2 = generateSimilarQuestion(englishQ, seen);
    const base2 = sim2.id.split('__sim_')[0];
    expect(base1).not.toBe(englishQ.id);
    expect(base2).not.toBe(base1);
    expect(base2).not.toBe(englishQ.id);
  });
});

describe('Test Builder & Router', () => {
  it('builds balanced periodic tests and topic mini-quizzes without writing questions or duplicates', () => {
    const res = buildPeriodicTest({
      mode: 'diagnostic',
      title: 'Test',
      subjectId: 'mixed',
      semester: 'all',
      questionCount: 9,
      durationMinutes: 15,
    });
    expect(res.questions).toHaveLength(9);
    const ids = res.questions.map((q) => q.id);
    expect(new Set(ids).size).toBe(9);
    expect(res.questions.some((q) => q.type === 'writing')).toBe(false);

    const mini = buildTopicMiniQuiz('tv-l9', 5);
    expect(mini.questions).toHaveLength(5);
    expect(mini.questions.every((q) => q.lessonId === 'tv-l9')).toBe(true);
    expect(mini.questions.some((q) => q.type === 'writing')).toBe(false);
  });

  it('parses hash routes with query parameters accurately', () => {
    expect(parseHashRoute('')).toEqual({ page: 'home' });
    expect(parseHashRoute('#/subjects/tieng-viet')).toEqual({ page: 'subjects', subjectId: 'tieng-viet' });
    expect(parseHashRoute('#/practice/toan-l1?level=thong-hieu')).toEqual({
      page: 'practice',
      lessonId: 'toan-l1',
      level: 'thong-hieu',
    });
    expect(parseHashRoute('#/topic-quiz/toan-l2')).toEqual({
      page: 'topic-quiz',
      lessonId: 'toan-l2',
    });
    expect(parseHashRoute('#/quick-practice?subject=toan')).toEqual({
      page: 'quick-practice',
      subjectId: 'toan',
    });
    expect(parseHashRoute('#/results/att-123')).toEqual({ page: 'results', attemptId: 'att-123' });
  });
});

describe('Storage, Progression & Recommendations', () => {
  it('tracks lesson completion, gentle difficulty unlock, wrong remediation, and badges', () => {
    let state = createInitialProgress();
    expect(getUnlockedDifficultiesForLesson(state, 'toan-l1')).toEqual(['nhan-biet']);

    state = applyLessonCompleted(state, 'toan-l1');
    expect(state.completedLessonIds).toContain('toan-l1');
    expect(state.xp).toBe(20);
    expect(state.earnedBadgeIds).toContain('first-lesson');

    const q1 = ALL_QUESTIONS.find((q) => q.lessonId === 'toan-l1' && q.difficulty === 'nhan-biet')!;
    const q2 = ALL_QUESTIONS.find((q) => q.lessonId === 'toan-l1' && q.id !== q1.id)!;

    const attempt: Attempt = {
      id: 'att-1',
      mode: 'practice',
      title: 'Test practice',
      subjectId: 'toan',
      lessonId: 'toan-l1',
      difficultyFilter: 'nhan-biet',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: 30,
      questionIds: [q1.id, q2.id],
      answers: [
        { questionId: q1.id, userAnswer: q1.correctAnswer, isCorrect: true, answeredAt: new Date().toISOString() },
        { questionId: q2.id, userAnswer: 'sai', isCorrect: false, answeredAt: new Date().toISOString() },
      ],
      correctCount: 1,
      totalCount: 2,
      percentage: 50,
      wrongQuestionIds: [q2.id],
      xpEarned: 15,
    };

    state = applyAttemptRecorded(state, attempt);
    expect(state.earnedBadgeIds).toContain('first-practice');
    expect(getUnlockedDifficultiesForLesson(state, 'toan-l1')).toContain('thong-hieu');
    expect(state.wrongCountByQuestionId[q2.id]).toBe(1);
    expect(getWeakTopics(state).length).toBe(1);

    state = applySimilarMastered(state, q2.id);
    expect(state.wrongCountByQuestionId[q2.id]).toBeUndefined();
    expect(state.earnedBadgeIds).toContain('mistake-fixer');

    const quests = getDailyQuestsStatus(state);
    expect(quests.every((q) => q.completed)).toBe(true);
  });

  it('auto-completes parent assignment when student practices that lesson and persists via localStorage', () => {
    let state = createInitialProgress();
    state = applyAddParentAssignment(state, 'toan', 'toan-l2', 'Ôn bảng nhân 6-9');
    expect(state.parentAssignments).toHaveLength(1);
    expect(state.parentAssignments[0].completed).toBe(false);

    const lesson = LESSON_BY_ID['toan-l2'];
    const attempt: Attempt = {
      id: 'att-2',
      mode: 'practice',
      title: lesson.title,
      subjectId: 'toan',
      lessonId: 'toan-l2',
      difficultyFilter: 'nhan-biet',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: 45,
      questionIds: ['toan-q7'],
      answers: [
        { questionId: 'toan-q7', userAnswer: '54', isCorrect: true, answeredAt: new Date().toISOString() },
      ],
      correctCount: 1,
      totalCount: 1,
      percentage: 100,
      wrongQuestionIds: [],
      xpEarned: 15,
    };

    state = applyAttemptRecorded(state, attempt);
    expect(state.parentAssignments[0].completed).toBe(true);

    saveProgress(state);
    const loaded = loadProgress();
    expect(loaded.parentAssignments[0].completed).toBe(true);
    expect(loaded.studySecondsByDate[getLocalDateKey()]).toBeGreaterThanOrEqual(45);

    const weekly = getWeeklyStudyChartData(loaded);
    expect(weekly).toHaveLength(7);
    expect(getSubjectMasteryStats(loaded).find((s) => s.subjectId === 'toan')?.averagePercentage).toBe(100);
    expect(getPracticedTopicsSummary(loaded).some((t) => t.unitId === 'toan-u2')).toBe(true);
  });

  it('prevents duplicate XP/submission and recovers cleanly from corrupted localStorage', () => {
    let state = createInitialProgress();
    state = applyLessonCompleted(state, 'toan-l1');
    expect(state.xp).toBe(20);
    // Repeated lesson completion does not re-award XP
    state = applyLessonCompleted(state, 'toan-l1');
    expect(state.xp).toBe(20);

    state = applySimilarMastered(state, 'toan-q1');
    expect(state.xp).toBe(30);
    // Repeated similar question mastery does not re-award XP
    state = applySimilarMastered(state, 'toan-q1');
    expect(state.xp).toBe(30);

    const att1: Attempt = {
      id: 'att-dup-1',
      mode: 'practice',
      title: 'Lần 1',
      subjectId: 'toan',
      lessonId: 'toan-l1',
      startedAt: new Date().toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds: 30,
      questionIds: ['toan-q1'],
      answers: [{ questionId: 'toan-q1', userAnswer: 'wrong', isCorrect: false, answeredAt: new Date().toISOString() }],
      correctCount: 0,
      totalCount: 1,
      percentage: 0,
      wrongQuestionIds: ['toan-q1'],
      xpEarned: 10,
    };
    state = applyAttemptRecorded(state, att1);
    const xpAfterFirst = state.xp;
    // Duplicate submission of exact same attempt ID is ignored
    state = applyAttemptRecorded(state, att1);
    expect(state.attempts).toHaveLength(1);
    expect(state.xp).toBe(xpAfterFirst);

    // Retrying creates a new attempt without altering the first attempt record
    const att2: Attempt = { ...att1, id: 'att-retry-2', correctCount: 1, percentage: 100, wrongQuestionIds: [], xpEarned: 15, answers: [{ questionId: 'toan-q1', userAnswer: '695', isCorrect: true, answeredAt: new Date().toISOString() }] };
    state = applyAttemptRecorded(state, att2);
    expect(state.attempts).toHaveLength(2);
    expect(state.attempts[0].id).toBe('att-retry-2');
    expect(state.attempts[1].id).toBe('att-dup-1');
    expect(state.attempts[1].percentage).toBe(0);

    // Corrupted JSON in localStorage falls back safely
    window.localStorage.setItem(STORAGE_KEY, '{corrupted-json');
    const recovered = loadProgress();
    expect(recovered.attempts).toEqual([]);
    expect(recovered.xp).toBe(0);
  });
});
