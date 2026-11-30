import { AnswerRecord, Question } from '../types/curriculum';

export interface WritingCriterionResult {
  key: 'content' | 'structure' | 'expression' | 'spelling';
  label: string;
  passed: boolean;
  feedback: string;
}

export interface WritingEvaluationResult {
  isPassed: boolean;
  passedCount: number;
  totalCriteria: number;
  wordCount: number;
  sentenceCount: number;
  criteria: WritingCriterionResult[];
  summaryFeedback: string;
}

export function evaluateWritingRubric(question: Question, rawText: string): WritingEvaluationResult {
  const guide = question.writingGuide;
  const trimmed = rawText.trim();
  const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
  const wordCount = words.length;
  const lowerText = trimmed.toLowerCase();
  const uniqueWords = new Set(
    words.map((w) => w.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean)
  );
  const sentences = trimmed
    .split(/[.!?…\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 3);
  const sentenceCount = sentences.length;

  const minSentences = guide?.minSentences ?? 3;
  const minWords = guide?.minWords ?? 20;
  const keywords = guide?.keyIdeaKeywords ?? [];

  const matchedKeywords = keywords.filter((kw) => lowerText.includes(kw.toLowerCase())).length;
  const enoughEffortForContent =
    (matchedKeywords >= 1 && wordCount >= Math.max(8, Math.floor(minWords * 0.55))) ||
    (wordCount >= minWords && uniqueWords.size >= Math.min(12, Math.ceil(minWords * 0.5)));

  const contentPass = wordCount >= 8 && enoughEffortForContent;
  const structurePass = sentenceCount >= minSentences;
  const expressionPass =
    wordCount >= minWords && uniqueWords.size >= Math.min(10, Math.ceil(minWords * 0.45));
  const startsCapital = /^\p{Lu}/u.test(trimmed);
  const endsPunctuation = /[.!?…]$/.test(trimmed);
  const noBrokenPunct = !/[!?.,]{3,}/.test(trimmed);
  const spellingPass = wordCount >= 5 && startsCapital && endsPunctuation && noBrokenPunct;

  const criteria: WritingCriterionResult[] = [
    {
      key: 'content',
      label: 'Nội dung đúng trọng tâm',
      passed: contentPass,
      feedback: contentPass
        ? 'Con đã bám sát yêu cầu đề bài và nêu được ý chính.'
        : `Hãy viết rõ hơn về chủ đề đề bài nêu (dựa theo gợi ý: ${
            guide?.rubric.content ?? 'nêu đủ sự việc/đặc điểm chính'
          }).`,
    },
    {
      key: 'structure',
      label: 'Trình tự & Bố cục câu',
      passed: structurePass,
      feedback: structurePass
        ? `Bài có ${sentenceCount} câu rõ ý, bảo đảm độ dài tối thiểu ${minSentences} câu.`
        : `Hiện mới tách được ${sentenceCount}/${minSentences} câu. Con nên viết thêm câu mở ý, thân ý hoặc câu kết để đủ ${minSentences} câu trở lên.`,
    },
    {
      key: 'expression',
      label: 'Cách diễn đạt mạch lạc',
      passed: expressionPass,
      feedback: expressionPass
        ? `Diễn đạt tự nhiên với ${wordCount} từ (${uniqueWords.size} từ khác nhau).`
        : `Đoạn viết hiện có ${wordCount} từ (nên đạt từ ${minWords} từ trở lên với câu văn trọn vẹn, tránh lặp một từ quá nhiều).`,
    },
    {
      key: 'spelling',
      label: 'Chính tả & Dấu câu cơ bản',
      passed: spellingPass,
      feedback: spellingPass
        ? 'Đã viết hoa đầu đoạn và kết thúc câu bằng dấu chấm/chấm than đúng quy tắc.'
        : 'Kiểm tra lại: chữ cái đầu đoạn cần viết hoa và cuối mỗi câu cần có dấu chấm (.) hoặc dấu chấm than (!).',
    },
  ];

  const passedCount = criteria.filter((c) => c.passed).length;
  const isPassed =
    passedCount >= 3 &&
    wordCount >= Math.max(8, Math.floor(minWords * 0.5)) &&
    uniqueWords.size >= 6;

  const summaryFeedback = isPassed
    ? `Đoạn viết đạt ${passedCount}/4 tiêu chí! Hãy đối chiếu thêm gợi ý lập ý và bài tham khảo để hoàn thiện câu chữ hay hơn nữa.`
    : `Đoạn viết mới đạt ${passedCount}/4 tiêu chí. Con xem các gợi ý màu cam bên dưới để bổ sung thêm ý, đủ câu và dấu câu nhé!`;

  return {
    isPassed,
    passedCount,
    totalCriteria: 4,
    wordCount,
    sentenceCount,
    criteria,
    summaryFeedback,
  };
}

export function normalizeAnswerString(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

function normalizeNumericSpacing(value: string): string {
  // Collapse spaces between digits e.g. "27 300" -> "27300"
  return normalizeAnswerString(value).replace(/(\d)\s+(?=\d)/g, '$1');
}

export function isQuestionAnswered(
  question: Question,
  userAnswer: string | string[] | Record<string, string> | undefined
): boolean {
  if (userAnswer === undefined) return false;
  if (question.type === 'matching') {
    const pairs = question.matchingPairs ?? [];
    if (typeof userAnswer !== 'object' || Array.isArray(userAnswer)) return false;
    return pairs.length > 0 && pairs.every((p) => Boolean(userAnswer[p.id]?.trim()));
  }
  if (question.type === 'ordering') {
    return Array.isArray(userAnswer) && userAnswer.length === (question.orderingItems?.length ?? 0);
  }
  if (question.type === 'writing') {
    return typeof userAnswer === 'string' && userAnswer.trim().length >= 5;
  }
  if (typeof userAnswer === 'string') {
    return userAnswer.trim().length > 0;
  }
  return false;
}

export function evaluateAnswer(
  question: Question,
  userAnswer: string | string[] | Record<string, string> | undefined
): boolean {
  if (!isQuestionAnswered(question, userAnswer)) {
    return false;
  }

  if (question.type === 'writing') {
    const rawUser = typeof userAnswer === 'string' ? userAnswer : '';
    return evaluateWritingRubric(question, rawUser).isPassed;
  }

  if (question.type === 'matching') {
    const pairs = question.matchingPairs ?? [];
    const map = userAnswer as Record<string, string>;
    return pairs.every((p) => normalizeAnswerString(map[p.id] ?? '') === normalizeAnswerString(p.right));
  }

  if (question.type === 'ordering') {
    const expected = Array.isArray(question.correctAnswer)
      ? question.correctAnswer
      : [question.correctAnswer];
    const actual = Array.isArray(userAnswer) ? userAnswer : [];
    if (actual.length !== expected.length) return false;
    return expected.every((item, idx) => normalizeAnswerString(actual[idx] ?? '') === normalizeAnswerString(item));
  }

  const rawUser = typeof userAnswer === 'string' ? userAnswer : '';
  const expectedPrimary = Array.isArray(question.correctAnswer)
    ? question.correctAnswer[0] ?? ''
    : question.correctAnswer;

  if (question.type === 'fill-blank' || question.type === 'word-problem') {
    const candidates = [expectedPrimary, ...(question.acceptedVariants ?? [])];
    const normalizedUser = normalizeNumericSpacing(rawUser);
    return candidates.some((c) => normalizeNumericSpacing(c) === normalizedUser);
  }

  return normalizeAnswerString(rawUser) === normalizeAnswerString(expectedPrimary);
}

export function formatUserAnswer(
  question: Question,
  userAnswer: string | string[] | Record<string, string> | undefined
): string {
  if (!isQuestionAnswered(question, userAnswer)) {
    return 'Chưa trả lời';
  }
  if (question.type === 'matching') {
    const map = userAnswer as Record<string, string>;
    return (question.matchingPairs ?? [])
      .map((p) => `${p.left} → ${map[p.id] ?? '…'}`)
      .join(' | ');
  }
  if (question.type === 'ordering') {
    return (userAnswer as string[]).join(' → ');
  }
  return String(userAnswer);
}

export function formatCorrectAnswer(question: Question): string {
  if (question.type === 'writing') {
    return question.writingGuide?.sampleParagraph ?? 'Đoạn viết đáp ứng đầy đủ các tiêu chí theo hướng dẫn.';
  }
  if (question.type === 'matching') {
    return (question.matchingPairs ?? []).map((p) => `${p.left} → ${p.right}`).join(' | ');
  }
  if (question.type === 'ordering') {
    const arr = Array.isArray(question.correctAnswer)
      ? question.correctAnswer
      : [question.correctAnswer];
    return arr.join(' → ');
  }
  return Array.isArray(question.correctAnswer)
    ? question.correctAnswer.join(', ')
    : question.correctAnswer;
}

export function gradeAnswers(
  questions: Question[],
  answerMap: Record<string, string | string[] | Record<string, string>>
): {
  answers: AnswerRecord[];
  correctCount: number;
  totalCount: number;
  percentage: number;
  wrongQuestionIds: string[];
} {
  const now = new Date().toISOString();
  const answers: AnswerRecord[] = questions.map((q) => {
    const raw = answerMap[q.id];
    const isCorrect = evaluateAnswer(q, raw);
    return {
      questionId: q.id,
      userAnswer: raw ?? '',
      isCorrect,
      answeredAt: now,
    };
  });

  const correctCount = answers.filter((a) => a.isCorrect).length;
  const totalCount = questions.length;
  const percentage = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;
  const wrongQuestionIds = answers.filter((a) => !a.isCorrect).map((a) => a.questionId);

  return {
    answers,
    correctCount,
    totalCount,
    percentage,
    wrongQuestionIds,
  };
}
