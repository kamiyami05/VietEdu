import { ALL_QUESTIONS, LESSON_BY_ID, UNIT_BY_ID, getQuestionsByLesson } from '../data';
import { AttemptMode, DifficultyLevel, Question, Semester, SubjectId } from '../types/curriculum';

export function buildTopicMiniQuiz(lessonId: string, targetCount: number = 5): {
  questions: Question[];
  note: string;
} {
  const lesson = LESSON_BY_ID[lessonId];
  if (!lesson) {
    return { questions: [], note: 'Không tìm thấy chủ đề này.' };
  }
  const pool = getQuestionsByLesson(lessonId).filter((q) => q.type !== 'writing');
  if (pool.length === 0) {
    return { questions: [], note: 'Chủ đề chưa có câu hỏi kiểm tra ngắn.' };
  }

  const tierOrder: DifficultyLevel[] = ['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'];
  const picked: Question[] = [];
  const used = new Set<string>();

  for (const tier of tierOrder) {
    const candidates = shuffle(pool.filter((q) => q.difficulty === tier && !used.has(q.id)));
    if (candidates[0] && picked.length < targetCount) {
      picked.push(candidates[0]);
      used.add(candidates[0].id);
    }
  }

  for (const q of shuffle(pool.filter((q) => !used.has(q.id)))) {
    if (picked.length >= targetCount) break;
    picked.push(q);
    used.add(q.id);
  }

  return {
    questions: shuffle(picked),
    note: `Bài kiểm tra ngắn cuối chủ đề gồm ${picked.length} câu từ ngân hàng đã xác thực của "${lesson.title}".`,
  };
}

export interface TestConfig {
  mode: Extract<AttemptMode, 'diagnostic' | 'comprehensive' | 'midterm' | 'final' | 'custom-test'>;
  title: string;
  subjectId: SubjectId | 'mixed';
  semester: Semester | 'all';
  unitIds?: string[];
  questionCount: number;
  durationMinutes: number; // 0 means unlimited
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function getCandidateQuestionsForTest(config: Omit<TestConfig, 'questionCount' | 'durationMinutes' | 'title'>): Question[] {
  let pool = ALL_QUESTIONS.filter((q) => {
    if (q.type === 'writing') return false;
    if (config.subjectId === 'mixed') {
      // Core 3 subjects for balanced placement & comprehensive review
      if (!['toan', 'tieng-viet', 'tieng-anh'].includes(q.subjectId)) return false;
    } else if (q.subjectId !== config.subjectId) {
      return false;
    }

    if (config.unitIds && config.unitIds.length > 0 && !config.unitIds.includes(q.unitId)) {
      return false;
    }

    if (config.semester !== 'all') {
      const unit = UNIT_BY_ID[q.unitId];
      if (unit && unit.semester !== 'ca-nam' && unit.semester !== config.semester) {
        return false;
      }
    }

    if (config.mode === 'diagnostic') {
      return q.difficulty === 'nhan-biet' || q.difficulty === 'thong-hieu';
    }

    return true;
  });

  if (pool.length === 0 && config.subjectId !== 'mixed') {
    pool = ALL_QUESTIONS.filter((q) => q.subjectId === config.subjectId && q.type !== 'writing');
  }

  return pool;
}

export function buildPeriodicTest(config: TestConfig): {
  questions: Question[];
  note: string;
} {
  const pool = getCandidateQuestionsForTest(config);
  if (pool.length === 0) {
    return {
      questions: [],
      note: 'Không tìm thấy câu hỏi phù hợp với bộ lọc hiện tại.',
    };
  }

  const targetCount = Math.min(config.questionCount, pool.length);

  // Balance by difficulty tiers cleanly
  const tiers: DifficultyLevel[] = ['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'];
  const picked: Question[] = [];
  const usedIds = new Set<string>();

  if (config.subjectId === 'mixed') {
    const coreSubjects: SubjectId[] = ['toan', 'tieng-viet', 'tieng-anh'];
    const perSubject = Math.max(1, Math.floor(targetCount / coreSubjects.length));
    for (const sub of coreSubjects) {
      const subPool = shuffle(pool.filter((q) => q.subjectId === sub));
      for (const q of subPool.slice(0, perSubject)) {
        if (!usedIds.has(q.id) && picked.length < targetCount) {
          picked.push(q);
          usedIds.add(q.id);
        }
      }
    }
  } else {
    // Pick across all 4 tiers proportionally
    for (const tier of tiers) {
      const tierPool = shuffle(pool.filter((q) => q.difficulty === tier && !usedIds.has(q.id)));
      const take = Math.max(1, Math.floor(targetCount / 4));
      for (const q of tierPool.slice(0, take)) {
        if (picked.length < targetCount) {
          picked.push(q);
          usedIds.add(q.id);
        }
      }
    }
  }

  // Fill remainder cleanly
  const remaining = shuffle(pool.filter((q) => !usedIds.has(q.id)));
  for (const q of remaining) {
    if (picked.length >= targetCount) break;
    picked.push(q);
    usedIds.add(q.id);
  }

  const note =
    picked.length < config.questionCount
      ? `Ngân hàng hiện có ${picked.length} câu phù hợp với phạm vi đã chọn (đã lấy tối đa số câu hiện có).`
      : `Đã tạo đề luyện tập gồm ${picked.length} câu từ ngân hàng Vườn Tri Thức Lớp 3.`;

  // Preserve the balanced difficulty mix while varying the order on every start.
  return { questions: shuffle(picked), note };
}
