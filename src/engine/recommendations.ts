import {
  ALL_LESSONS,
  LESSON_BY_ID,
  QUESTION_BY_ID,
  UNIT_BY_ID,
  getLessonsBySubject,
} from '../data';
import { SUBJECTS } from '../data/subjects';
import { Lesson, Question, StudentProgress, SubjectId } from '../types/curriculum';
import { getLocalDateKey } from './storage';

export interface DailyStudyPoint {
  dateKey: string;
  label: string;
  minutes: number;
  seconds: number;
}

export interface SubjectStats {
  subjectId: SubjectId;
  subjectName: string;
  totalLessons: number;
  completedLessons: number;
  attemptsCount: number;
  answeredQuestions: number;
  correctQuestions: number;
  averagePercentage: number | null;
}

export interface WeakTopicSummary {
  unitId: string;
  unitTitle: string;
  subjectId: SubjectId;
  lessonId: string;
  wrongCount: number;
  totalAnswered: number;
  accuracy: number;
}

export interface FrequentWrongItem {
  question: Question;
  wrongCount: number;
}

export interface DailyQuestItem {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  xpReward: number;
  targetPath: string;
}

export function getWeeklyStudyChartData(progress: StudentProgress, refDate: Date = new Date()): DailyStudyPoint[] {
  const days: DailyStudyPoint[] = [];
  const weekdayNames = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(refDate);
    dt.setDate(dt.getDate() - offset);
    const key = getLocalDateKey(dt);
    const seconds = progress.studySecondsByDate[key] ?? 0;
    const label = `${weekdayNames[dt.getDay()]} (${dt.getDate()}/${dt.getMonth() + 1})`;
    days.push({
      dateKey: key,
      label,
      seconds,
      minutes: Math.round((seconds / 60) * 10) / 10,
    });
  }
  return days;
}

export function getSubjectMasteryStats(progress: StudentProgress): SubjectStats[] {
  return SUBJECTS.map((subject) => {
    const lessons = getLessonsBySubject(subject.id);
    const completedLessons = lessons.filter((l) => progress.completedLessonIds.includes(l.id)).length;

    let answeredQuestions = 0;
    let correctQuestions = 0;
    let attemptsCount = 0;

    for (const attempt of progress.attempts) {
      if (attempt.subjectId === subject.id) {
        attemptsCount += 1;
      }
      for (const ans of attempt.answers) {
        const q = QUESTION_BY_ID[ans.questionId];
        if (q && q.subjectId === subject.id) {
          answeredQuestions += 1;
          if (ans.isCorrect) correctQuestions += 1;
        }
      }
    }

    const averagePercentage =
      answeredQuestions > 0 ? Math.round((correctQuestions / answeredQuestions) * 100) : null;

    return {
      subjectId: subject.id,
      subjectName: subject.shortName,
      totalLessons: lessons.length,
      completedLessons,
      attemptsCount,
      answeredQuestions,
      correctQuestions,
      averagePercentage,
    };
  });
}

export function getWeakTopics(progress: StudentProgress): WeakTopicSummary[] {
  const unitStats = new Map<string, { total: number; wrong: number }>();

  for (const attempt of progress.attempts) {
    for (const ans of attempt.answers) {
      const q = QUESTION_BY_ID[ans.questionId];
      if (!q) continue;
      const cur = unitStats.get(q.unitId) ?? { total: 0, wrong: 0 };
      cur.total += 1;
      if (!ans.isCorrect) cur.wrong += 1;
      unitStats.set(q.unitId, cur);
    }
  }

  // Track currently uncleared wrong count per unit as well
  const unclearedByUnit = new Map<string, number>();
  for (const [qid, count] of Object.entries(progress.wrongCountByQuestionId)) {
    const q = QUESTION_BY_ID[qid];
    if (!q || count <= 0) continue;
    unclearedByUnit.set(q.unitId, (unclearedByUnit.get(q.unitId) ?? 0) + count);
    if (!unitStats.has(q.unitId)) {
      unitStats.set(q.unitId, { total: count, wrong: count });
    }
  }

  const weak: WeakTopicSummary[] = [];
  for (const [unitId, stats] of unitStats.entries()) {
    const unit = UNIT_BY_ID[unitId];
    if (!unit) continue;
    const accuracy = stats.total > 0 ? Math.round(((stats.total - stats.wrong) / stats.total) * 100) : 0;
    const uncleared = unclearedByUnit.get(unitId) ?? 0;
    if ((stats.wrong > 0 && accuracy < 80) || uncleared > 0) {
      const lesson = ALL_LESSONS.find((l) => l.unitId === unitId);
      if (lesson) {
        weak.push({
          unitId,
          unitTitle: unit.title,
          subjectId: unit.subjectId,
          lessonId: lesson.id,
          wrongCount: Math.max(stats.wrong, uncleared),
          totalAnswered: stats.total,
          accuracy,
        });
      }
    }
  }

  return weak.sort((a, b) => a.accuracy - b.accuracy || b.wrongCount - a.wrongCount);
}

export interface PracticedTopicSummary {
  unitId: string;
  unitTitle: string;
  subjectId: SubjectId;
  lessonId: string;
  answeredCount: number;
  correctCount: number;
  accuracy: number;
}

export function getPracticedTopicsSummary(progress: StudentProgress): PracticedTopicSummary[] {
  const unitMap = new Map<string, { answered: number; correct: number }>();

  for (const uid of progress.practicedUnitIds ?? []) {
    if (UNIT_BY_ID[uid] && !unitMap.has(uid)) {
      unitMap.set(uid, { answered: 0, correct: 0 });
    }
  }

  for (const att of progress.attempts) {
    for (const ans of att.answers) {
      const q = QUESTION_BY_ID[ans.questionId];
      if (!q) continue;
      const cur = unitMap.get(q.unitId) ?? { answered: 0, correct: 0 };
      cur.answered += 1;
      if (ans.isCorrect) cur.correct += 1;
      unitMap.set(q.unitId, cur);
    }
  }

  const list: PracticedTopicSummary[] = [];
  for (const [unitId, stats] of unitMap.entries()) {
    const unit = UNIT_BY_ID[unitId];
    const lesson = ALL_LESSONS.find((l) => l.unitId === unitId);
    if (!unit || !lesson) continue;
    list.push({
      unitId,
      unitTitle: unit.title,
      subjectId: unit.subjectId,
      lessonId: lesson.id,
      answeredCount: stats.answered,
      correctCount: stats.correct,
      accuracy: stats.answered > 0 ? Math.round((stats.correct / stats.answered) * 100) : 0,
    });
  }
  return list;
}

export function getFrequentWrongQuestions(progress: StudentProgress): FrequentWrongItem[] {
  const items: FrequentWrongItem[] = [];
  for (const [qid, count] of Object.entries(progress.wrongCountByQuestionId)) {
    if (count > 0 && QUESTION_BY_ID[qid]) {
      items.push({
        question: QUESTION_BY_ID[qid],
        wrongCount: count,
      });
    }
  }
  return items.sort((a, b) => b.wrongCount - a.wrongCount);
}

export function getRecentLesson(progress: StudentProgress): Lesson | null {
  for (const attempt of progress.attempts) {
    if (attempt.lessonId && LESSON_BY_ID[attempt.lessonId]) {
      return LESSON_BY_ID[attempt.lessonId];
    }
  }
  for (let i = progress.viewedLessonIds.length - 1; i >= 0; i--) {
    const id = progress.viewedLessonIds[i];
    if (LESSON_BY_ID[id]) return LESSON_BY_ID[id];
  }
  return null;
}

export function getNextRecommendedLessons(progress: StudentProgress, limit: number = 3): Lesson[] {
  const seen = new Set<string>();
  const picks: Lesson[] = [];

  // 1. Parent assignments not yet completed
  for (const task of progress.parentAssignments) {
    if (!task.completed && LESSON_BY_ID[task.lessonId] && !seen.has(task.lessonId)) {
      picks.push(LESSON_BY_ID[task.lessonId]);
      seen.add(task.lessonId);
    }
  }

  // 2. Lessons tied to weak topics
  for (const weak of getWeakTopics(progress)) {
    if (!seen.has(weak.lessonId) && LESSON_BY_ID[weak.lessonId]) {
      picks.push(LESSON_BY_ID[weak.lessonId]);
      seen.add(weak.lessonId);
    }
  }

  // 3. Unfinished core lessons
  for (const lesson of ALL_LESSONS) {
    if (
      !seen.has(lesson.id) &&
      !progress.completedLessonIds.includes(lesson.id) &&
      ['toan', 'tieng-viet', 'tieng-anh'].includes(lesson.subjectId)
    ) {
      picks.push(lesson);
      seen.add(lesson.id);
    }
    if (picks.length >= limit) break;
  }

  return picks.slice(0, limit);
}

export function getDailyQuestsStatus(progress: StudentProgress): DailyQuestItem[] {
  const dateKey = getLocalDateKey();
  const completedIds = new Set(progress.dailyQuestsCompletedByDate[dateKey] ?? []);
  const wrongItems = getFrequentWrongQuestions(progress);
  const nextLesson = getNextRecommendedLessons(progress, 1)[0] ?? ALL_LESSONS[0];

  return [
    {
      id: 'daily-lesson',
      title: 'Đọc hiểu 1 bài giảng lý thuyết',
      description: `Mở bài học "${nextLesson.title}" và bấm hoàn thành phần ghi nhớ.`,
      completed: completedIds.has('daily-lesson'),
      xpReward: 20,
      targetPath: `/lesson/${nextLesson.id}`,
    },
    {
      id: 'daily-practice',
      title: 'Hoàn thành 1 lượt luyện tập hôm nay',
      description: 'Làm bài tập tương tác bất kì và đọc lời giải từng bước.',
      completed: completedIds.has('daily-practice'),
      xpReward: 25,
      targetPath: `/practice/${nextLesson.id}`,
    },
    {
      id: 'daily-fix-mistake',
      title: 'Thử lại 1 câu hỏi từng làm nhầm',
      description:
        wrongItems.length > 0
          ? `Con đang có ${wrongItems.length} câu cần ôn lại — thử bấm "Thử câu tương tự" nhé!`
          : 'Khi làm nhầm câu nào, bấm "Thử câu tương tự" ở trang kết quả để hiểu sâu hơn.',
      completed: completedIds.has('daily-fix-mistake'),
      xpReward: 10,
      targetPath: wrongItems.length > 0 ? '/review-mistakes' : `/practice/${nextLesson.id}`,
    },
  ];
}
