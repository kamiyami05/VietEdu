import { describe, expect, it } from 'vitest';
import {
  ALL_LESSONS,
  ALL_QUESTIONS,
  ALL_UNITS,
  LESSON_BY_ID,
  UNIT_BY_ID,
} from '../data';
import { CURRICULUM_MAP } from '../data/curriculumMap';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { evaluateAnswer, evaluateWritingRubric } from '../engine/grading';
import { generateSimilarQuestion } from '../engine/similarQuestions';

describe('Curriculum & Question Bank Integrity', () => {
  it('covers all 9 subject groups with units and lessons', () => {
    expect(SUBJECTS).toHaveLength(9);
    for (const subject of SUBJECTS) {
      const units = ALL_UNITS.filter((u) => u.subjectId === subject.id);
      const lessons = ALL_LESSONS.filter((l) => l.subjectId === subject.id);
      expect(units.length, `Subject ${subject.id} should have units`).toBeGreaterThan(0);
      expect(lessons.length, `Subject ${subject.id} should have lessons`).toBeGreaterThan(0);
    }
  });

  it('has unique IDs for all units, lessons, questions, and curriculum map entries', () => {
    const unitIds = ALL_UNITS.map((u) => u.id);
    expect(new Set(unitIds).size).toBe(unitIds.length);

    const lessonIds = ALL_LESSONS.map((l) => l.id);
    expect(new Set(lessonIds).size).toBe(lessonIds.length);

    const questionIds = ALL_QUESTIONS.map((q) => q.id);
    expect(new Set(questionIds).size).toBe(questionIds.length);

    const mapIds = CURRICULUM_MAP.map((m) => m.id);
    expect(new Set(mapIds).size).toBe(mapIds.length);
  });

  it('validates every lesson structure and foreign keys', () => {
    for (const lesson of ALL_LESSONS) {
      expect(SUBJECT_MAP[lesson.subjectId]).toBeDefined();
      expect(UNIT_BY_ID[lesson.unitId], `Lesson ${lesson.id} missing unit ${lesson.unitId}`).toBeDefined();
      expect(lesson.title.trim().length).toBeGreaterThan(0);
      expect(lesson.objectives.length).toBeGreaterThan(0);
      expect(lesson.knowledgeChunks.length).toBeGreaterThan(0);
      expect(lesson.examples.length).toBeGreaterThan(0);
      expect(lesson.rememberPoints.length).toBeGreaterThan(0);
      expect(lesson.quickChecks.length).toBeGreaterThan(0);
      for (const qc of lesson.quickChecks) {
        expect(qc.options.length).toBeGreaterThanOrEqual(2);
        expect(qc.correctIndex).toBeGreaterThanOrEqual(0);
        expect(qc.correctIndex).toBeLessThan(qc.options.length);
        expect(qc.explanation.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('validates every question answer, options, matching pairs, ordering, and sibling links', () => {
    for (const q of ALL_QUESTIONS) {
      expect(SUBJECT_MAP[q.subjectId]).toBeDefined();
      expect(UNIT_BY_ID[q.unitId], `Question ${q.id} missing unit ${q.unitId}`).toBeDefined();
      expect(LESSON_BY_ID[q.lessonId], `Question ${q.id} missing lesson ${q.lessonId}`).toBeDefined();
      expect(q.prompt.trim().length).toBeGreaterThan(0);
      expect(q.explanation.trim().length).toBeGreaterThan(0);
      expect(q.sourceNote.trim().length).toBeGreaterThan(0);

      if (q.type === 'single-choice' || q.type === 'reading' || q.type === 'image-choice') {
        expect(q.options?.length, `Question ${q.id} options`).toBeGreaterThanOrEqual(2);
        expect(new Set(q.options).size, `Question ${q.id} duplicate options`).toBe(q.options!.length);
        expect(typeof q.correctAnswer).toBe('string');
        expect(q.options, `Question ${q.id} answer in options`).toContain(q.correctAnswer);
        expect(evaluateAnswer(q, q.correctAnswer)).toBe(true);
      } else if (q.type === 'true-false') {
        expect(['Đúng', 'Sai']).toContain(q.correctAnswer);
        expect(evaluateAnswer(q, q.correctAnswer)).toBe(true);
      } else if (q.type === 'fill-blank' || q.type === 'word-problem') {
        expect(typeof q.correctAnswer).toBe('string');
        expect((q.correctAnswer as string).trim().length).toBeGreaterThan(0);
        expect(evaluateAnswer(q, q.correctAnswer)).toBe(true);
      } else if (q.type === 'matching') {
        const pairs = q.matchingPairs ?? [];
        expect(pairs.length).toBeGreaterThanOrEqual(2);
        expect(new Set(pairs.map((p) => p.id)).size).toBe(pairs.length);
        const answerObj = Object.fromEntries(pairs.map((p) => [p.id, p.right]));
        expect(evaluateAnswer(q, answerObj)).toBe(true);
      } else if (q.type === 'ordering') {
        const items = q.orderingItems ?? [];
        const expected = Array.isArray(q.correctAnswer) ? q.correctAnswer : [];
        expect(items.length).toBeGreaterThanOrEqual(2);
        expect(expected.length).toBe(items.length);
        expect([...items].sort()).toEqual([...expected].sort());
        expect(items, `Question ${q.id} orderingItems should not start already solved`).not.toEqual(expected);
        expect(evaluateAnswer(q, expected)).toBe(true);
      } else if (q.type === 'writing') {
        expect(q.writingGuide, `Question ${q.id} missing writingGuide`).toBeDefined();
        const guide = q.writingGuide!;
        expect(guide.promptTitle.trim().length).toBeGreaterThan(0);
        expect(guide.outlineHints.length).toBeGreaterThanOrEqual(2);
        expect(guide.sampleParagraph.trim().length).toBeGreaterThan(25);
        expect(guide.minSentences).toBeGreaterThanOrEqual(2);
        expect(guide.minWords).toBeGreaterThanOrEqual(10);
        expect(guide.keyIdeaKeywords.length).toBeGreaterThanOrEqual(3);
        expect(guide.rubric.content.trim().length).toBeGreaterThan(0);
        expect(guide.rubric.structure.trim().length).toBeGreaterThan(0);
        expect(guide.rubric.expression.trim().length).toBeGreaterThan(0);
        expect(guide.rubric.spelling.trim().length).toBeGreaterThan(0);
        expect(
          evaluateWritingRubric(q, guide.sampleParagraph).isPassed,
          `Sample paragraph for ${q.id} should pass rubric`
        ).toBe(true);
        expect(evaluateAnswer(q, guide.sampleParagraph)).toBe(true);
        expect(evaluateAnswer(q, 'abc')).toBe(false);
      }

      if (q.similarSiblingId) {
        expect(
          ALL_QUESTIONS.some((cand) => cand.id === q.similarSiblingId),
          `Question ${q.id} invalid similarSiblingId ${q.similarSiblingId}`
        ).toBe(true);
      }

      if (q.similarTemplate) {
        for (let run = 0; run < 10; run++) {
          const sim = generateSimilarQuestion(q);
          expect(sim.id).not.toBe(q.id);
          expect(sim.prompt.trim().length).toBeGreaterThan(0);
          if (sim.type === 'single-choice') {
            expect(sim.options).toContain(sim.correctAnswer);
          }
          expect(evaluateAnswer(sim, sim.correctAnswer)).toBe(true);
        }
      }
    }
  });

  it('meets Prompt 2 depth targets for Math (10 units, >=3 examples, >=10 Qs/unit) and Vietnamese (12 units, >=3 examples, >=10 Qs/unit)', () => {
    const mathUnits = ALL_UNITS.filter((u) => u.subjectId === 'toan');
    expect(mathUnits.length).toBeGreaterThanOrEqual(10);
    for (const u of mathUnits) {
      const lesson = ALL_LESSONS.find((l) => l.unitId === u.id)!;
      expect(lesson.examples.length, `${lesson.id} examples`).toBeGreaterThanOrEqual(3);
      const qs = ALL_QUESTIONS.filter((q) => q.unitId === u.id);
      expect(qs.length, `${u.id} question count`).toBeGreaterThanOrEqual(10);
      expect(qs.some((q) => q.difficulty === 'nhan-biet')).toBe(true);
      expect(qs.some((q) => q.difficulty === 'thong-hieu')).toBe(true);
      expect(qs.some((q) => q.difficulty === 'van-dung')).toBe(true);
    }

    const vnUnits = ALL_UNITS.filter((u) => u.subjectId === 'tieng-viet');
    expect(vnUnits.length).toBeGreaterThanOrEqual(12);
    for (const u of vnUnits) {
      const lesson = ALL_LESSONS.find((l) => l.unitId === u.id)!;
      expect(lesson.examples.length, `${lesson.id} examples`).toBeGreaterThanOrEqual(3);
      const qs = ALL_QUESTIONS.filter((q) => q.unitId === u.id);
      expect(qs.length, `${u.id} question count`).toBeGreaterThanOrEqual(10);
    }

    const writingQuestions = ALL_QUESTIONS.filter((q) => q.type === 'writing');
    expect(writingQuestions.length).toBeGreaterThanOrEqual(5);

    // Every unit across all 9 subjects meets >=2 examples, >=2 quickChecks, and >=10 questions
    expect(ALL_UNITS.length).toBeGreaterThanOrEqual(55);
    expect(ALL_LESSONS.length).toBeGreaterThanOrEqual(55);
    expect(ALL_QUESTIONS.length).toBeGreaterThanOrEqual(550);
    for (const u of ALL_UNITS) {
      const lesson = ALL_LESSONS.find((l) => l.unitId === u.id)!;
      expect(lesson.examples.length, `${lesson.id} examples`).toBeGreaterThanOrEqual(2);
      expect(lesson.quickChecks.length, `${lesson.id} quickChecks`).toBeGreaterThanOrEqual(2);
      const qs = ALL_QUESTIONS.filter((q) => q.unitId === u.id);
      expect(qs.length, `${u.id} question count`).toBeGreaterThanOrEqual(10);
      expect(qs.some((q) => q.difficulty === 'nhan-biet')).toBe(true);
      expect(qs.some((q) => q.difficulty === 'thong-hieu')).toBe(true);
      expect(qs.some((q) => q.difficulty === 'van-dung')).toBe(true);
      expect(qs.some((q) => q.difficulty === 'thu-thach')).toBe(true);
    }
  });

  it('validates curriculum map entries point to real units', () => {
    for (const entry of CURRICULUM_MAP) {
      expect(SUBJECT_MAP[entry.subjectId]).toBeDefined();
      for (const uid of entry.linkedUnitIds) {
        expect(UNIT_BY_ID[uid], `Curriculum map ${entry.id} missing unit ${uid}`).toBeDefined();
      }
    }
  });
});
