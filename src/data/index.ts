import { Lesson, Question, SubjectId, Unit } from '../types/curriculum';
import { MATH_LESSONS, MATH_QUESTIONS, MATH_UNITS } from './mathData';
import { VIETNAMESE_LESSONS, VIETNAMESE_QUESTIONS, VIETNAMESE_UNITS } from './vietnameseData';
import { ENGLISH_LESSONS, ENGLISH_QUESTIONS, ENGLISH_UNITS } from './englishData';
import { TNXH_LESSONS, TNXH_QUESTIONS, TNXH_UNITS } from './scienceSocialData';
import { ETHICS_LESSONS, ETHICS_QUESTIONS, ETHICS_UNITS } from './ethicsData';
import { TECH_INFO_LESSONS, TECH_INFO_QUESTIONS, TECH_INFO_UNITS } from './techInfoData';
import { SUPPLEMENTARY_LESSONS, SUPPLEMENTARY_QUESTIONS, SUPPLEMENTARY_UNITS } from './supplementaryData';

export const ALL_UNITS: Unit[] = [
  ...MATH_UNITS,
  ...VIETNAMESE_UNITS,
  ...ENGLISH_UNITS,
  ...TNXH_UNITS,
  ...ETHICS_UNITS,
  ...TECH_INFO_UNITS,
  ...SUPPLEMENTARY_UNITS,
];

export const ALL_LESSONS: Lesson[] = [
  ...MATH_LESSONS,
  ...VIETNAMESE_LESSONS,
  ...ENGLISH_LESSONS,
  ...TNXH_LESSONS,
  ...ETHICS_LESSONS,
  ...TECH_INFO_LESSONS,
  ...SUPPLEMENTARY_LESSONS,
];

export const ALL_QUESTIONS: Question[] = [
  ...MATH_QUESTIONS,
  ...VIETNAMESE_QUESTIONS,
  ...ENGLISH_QUESTIONS,
  ...TNXH_QUESTIONS,
  ...ETHICS_QUESTIONS,
  ...TECH_INFO_QUESTIONS,
  ...SUPPLEMENTARY_QUESTIONS,
];

export const UNIT_BY_ID: Record<string, Unit> = Object.fromEntries(ALL_UNITS.map((u) => [u.id, u]));
export const LESSON_BY_ID: Record<string, Lesson> = Object.fromEntries(ALL_LESSONS.map((l) => [l.id, l]));
export const QUESTION_BY_ID: Record<string, Question> = Object.fromEntries(ALL_QUESTIONS.map((q) => [q.id, q]));

export function getUnitsBySubject(subjectId: SubjectId): Unit[] {
  return ALL_UNITS.filter((u) => u.subjectId === subjectId).sort((a, b) => a.order - b.order);
}

export function getLessonsBySubject(subjectId: SubjectId): Lesson[] {
  return ALL_LESSONS.filter((l) => l.subjectId === subjectId).sort((a, b) => a.order - b.order);
}

export function getQuestionsByLesson(lessonId: string): Question[] {
  return ALL_QUESTIONS.filter((q) => q.lessonId === lessonId);
}

export function getQuestionsBySubject(subjectId: SubjectId): Question[] {
  return ALL_QUESTIONS.filter((q) => q.subjectId === subjectId);
}
