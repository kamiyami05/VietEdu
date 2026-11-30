import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { ALL_QUESTIONS, LESSON_BY_ID, getQuestionsByLesson } from '../data';
import { SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import {
  evaluateAnswer,
  evaluateWritingRubric,
  formatCorrectAnswer,
  gradeAnswers,
  isQuestionAnswered,
} from '../engine/grading';
import { getFrequentWrongQuestions } from '../engine/recommendations';
import { getUnlockedDifficultiesForLesson } from '../engine/storage';
import { buildTopicMiniQuiz } from '../engine/testBuilder';
import { Attempt, AttemptMode, DifficultyLevel, Question, SubjectId } from '../types/curriculum';
import { EmptyState } from '../components/EmptyState';
import { Mascot } from '../components/Mascot';
import { DIFFICULTY_META, QuestionRenderer } from '../components/QuestionRenderer';

type PracticeSource =
  | { kind: 'lesson'; lessonId: string; initialLevel?: string }
  | { kind: 'topic-quiz'; lessonId: string }
  | { kind: 'quick'; subjectId?: string }
  | { kind: 'mistakes' };

function buildInitialAnswerMap(questions: Question[]): Record<string, string | string[] | Record<string, string>> {
  const map: Record<string, string | string[] | Record<string, string>> = {};
  for (const q of questions) {
    if (q.type === 'ordering' && q.orderingItems) {
      map[q.id] = [...q.orderingItems];
    }
  }
  return map;
}

export function PracticePage({ source }: { source: PracticeSource }) {
  const { progress, navigate, submitAttempt } = useLearning();

  const lesson =
    source.kind === 'lesson' || source.kind === 'topic-quiz'
      ? LESSON_BY_ID[source.lessonId]
      : undefined;

  const unlockedLevels = useMemo(() => {
    if (source.kind !== 'lesson') return ['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'] as DifficultyLevel[];
    return getUnlockedDifficultiesForLesson(progress, source.lessonId);
  }, [progress, source]);

  // Mode for lesson practice: 'select' tier screen vs 'active' runner
  const [selectedTier, setSelectedTier] = useState<DifficultyLevel | 'all'>(() => {
    if (source.kind === 'lesson' && source.initialLevel) {
      const lvl = source.initialLevel as DifficultyLevel;
      if (['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'].includes(lvl)) {
        return lvl;
      }
    }
    return 'nhan-biet';
  });

  const [sessionQuestions, setSessionQuestions] = useState<Question[] | null>(null);
  const [sessionTitle, setSessionTitle] = useState('');
  const [sessionMode, setSessionMode] = useState<AttemptMode>('practice');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | Record<string, string>>>({});
  const [checkedMap, setCheckedMap] = useState<Record<string, boolean>>({});
  const [startedAt, setStartedAt] = useState<number>(() => Date.now());
  const submittedRef = useRef(false);

  const startSession = (
    questions: Question[],
    title: string,
    mode: AttemptMode,
    tier: DifficultyLevel | 'all'
  ) => {
    submittedRef.current = false;
    setSelectedTier(tier);
    setSessionQuestions(questions);
    setSessionTitle(title);
    setSessionMode(mode);
    setCurrentIdx(0);
    setAnswers(buildInitialAnswerMap(questions));
    setCheckedMap({});
    setStartedAt(Date.now());
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Auto-initialize topic quiz, quick sprint, or mistake review
  useEffect(() => {
    if (source.kind === 'quick') {
      const pool = ALL_QUESTIONS.filter((q) => {
        if (q.type === 'writing') return false;
        if (source.subjectId && SUBJECT_MAP[source.subjectId as SubjectId]) {
          return q.subjectId === source.subjectId;
        }
        return ['toan', 'tieng-viet', 'tieng-anh'].includes(q.subjectId);
      });
      const picked = [...pool]
        .filter((q) => q.difficulty === 'nhan-biet' || q.difficulty === 'thong-hieu')
        .sort(() => Math.random() - 0.5)
        .slice(0, 10);
      const subName =
        source.subjectId && SUBJECT_MAP[source.subjectId as SubjectId]
          ? SUBJECT_MAP[source.subjectId as SubjectId].shortName
          : 'Tổng hợp 3 môn';
      startSession(picked, `Luyện tập nhanh: ${subName}`, 'quick-sprint', 'all');
    } else if (source.kind === 'topic-quiz') {
      const { questions } = buildTopicMiniQuiz(source.lessonId, 10);
      const topicTitle = LESSON_BY_ID[source.lessonId]?.title ?? '';
      startSession(questions, `Kiểm tra ngắn cuối chủ đề: ${topicTitle}`, 'topic-quiz', 'all');
    } else if (source.kind === 'mistakes') {
      const wrongItems = getFrequentWrongQuestions(progress).map((item) => item.question);
      if (wrongItems.length > 0) {
        startSession(wrongItems.slice(0, 8), 'Ôn lại các câu từng làm nhầm', 'weak-review', 'all');
      } else {
        setSessionQuestions([]);
      }
    } else {
      // Reset to tier picker when lesson changes
      setSessionQuestions(null);
      if (
        source.initialLevel &&
        ['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'].includes(source.initialLevel)
      ) {
        setSelectedTier(source.initialLevel as DifficultyLevel);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    source.kind,
    source.kind === 'lesson' || source.kind === 'topic-quiz' ? source.lessonId : '',
    source.kind === 'lesson' ? source.initialLevel ?? '' : '',
    source.kind === 'quick' ? source.subjectId : '',
  ]);

  if ((source.kind === 'lesson' || source.kind === 'topic-quiz') && !lesson) {
    return (
      <EmptyState
        title="Không tìm thấy bài luyện tập"
        description="Hãy chọn một bài học từ Danh mục môn học để bắt đầu luyện tập nhé!"
        actionLabel="Về Danh mục môn học"
        onAction={() => navigate('/subjects')}
      />
    );
  }

  if (source.kind === 'mistakes' && sessionQuestions && sessionQuestions.length === 0) {
    return (
      <EmptyState
        title="Chưa có câu nào cần ôn lại!"
        description="Con đang làm rất tốt hoặc chưa có lỗi sai nào cần sửa. Hãy thử một bài luyện tập mới hoặc làm đề kiểm tra tổng hợp nhé."
        actionLabel="Đi tới Danh mục môn học"
        onAction={() => navigate('/subjects')}
      />
    );
  }

  // Lesson Difficulty Selector View
  if (source.kind === 'lesson' && lesson && sessionQuestions === null) {
    const lessonQuestions = getQuestionsByLesson(lesson.id);
    const subject = SUBJECT_MAP[lesson.subjectId];
    const tiers: DifficultyLevel[] = ['nhan-biet', 'thong-hieu', 'van-dung', 'thu-thach'];

    return (
      <div className="max-w-3xl mx-auto space-y-6 pb-12">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigate(`/lesson/${lesson.id}`)}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại bài giảng</span>
          </button>
          <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${subject.badgeBg}`}>
            {subject.shortName}
          </span>
        </div>

        <div className="card-garden p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-black text-2xl text-slate-900">
                Luyện tập: {lesson.title}
              </h1>
              <p className="text-sm text-slate-600 mt-1">
                Chọn mức độ phù hợp. Hoàn thành 1 lượt mức cơ bản sẽ mở khóa mức tiếp theo — làm sai
                cũng không bị trừ điểm hay phạt nhé!
              </p>
            </div>
            <Mascot mood="happy" size={64} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            {tiers.map((tier, idx) => {
              const meta = DIFFICULTY_META[tier];
              const tierQs = lessonQuestions.filter((q) => q.difficulty === tier);
              const unlocked = unlockedLevels.includes(tier);
              const prevTierName = idx > 0 ? DIFFICULTY_META[tiers[idx - 1]].label : '';

              return (
                <div
                  key={tier}
                  className={`p-4 rounded-2xl border-2 flex flex-col justify-between gap-3 ${
                    unlocked
                      ? selectedTier === tier
                        ? 'bg-sky-50/40 border-sky-500 ring-2 ring-sky-200'
                        : 'bg-white border-slate-200 hover:border-sky-400'
                      : 'bg-slate-50 border-slate-200 opacity-80'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full border ${meta.badgeClass}`}>
                        {meta.label}
                      </span>
                      <span className="text-xs font-bold text-slate-500">{tierQs.length} câu</span>
                    </div>
                    <p className="text-sm text-slate-700 font-semibold">{meta.desc}</p>
                    {!unlocked && (
                      <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-2.5 py-1.5 flex items-center gap-1.5">
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                        <span>Luyện xong 1 lượt {prevTierName} để mở khóa nhé!</span>
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={!unlocked || tierQs.length === 0}
                    onClick={() =>
                      startSession(
                        tierQs,
                        `${lesson.title} (${meta.label})`,
                        'practice',
                        tier
                      )
                    }
                    className={`btn-tactile w-full py-2.5 rounded-xl font-bold text-sm inline-flex items-center justify-center gap-1.5 border ${
                      unlocked && tierQs.length > 0
                        ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-800 cursor-pointer'
                        : 'bg-slate-200 text-slate-500 border-slate-300 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Play className="w-4 h-4 fill-current" />
                        <span>{tierQs.length > 0 ? 'Bắt đầu mức này' : 'Chưa có câu ở mức này'}</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4" />
                        <span>Chưa mở khóa</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Option to practice all unlocked questions */}
          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-slate-600">
              Hoặc luyện tổng hợp tất cả các câu của bài thuộc các mức đã mở khóa:
            </div>
            <button
              type="button"
              onClick={() => {
                const unlockedQs = lessonQuestions.filter((q) => unlockedLevels.includes(q.difficulty));
                startSession(
                  unlockedQs.length > 0 ? unlockedQs : lessonQuestions,
                  `Luyện tập: ${lesson.title}`,
                  'practice',
                  unlockedLevels.includes('thong-hieu') ? 'all' : 'nhan-biet'
                );
              }}
              className="btn-tactile inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm border border-emerald-800 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                Luyện toàn bộ bài đã mở ({lessonQuestions.filter((q) => unlockedLevels.includes(q.difficulty)).length} câu)
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Active Interactive Question Runner
  const questions = sessionQuestions ?? [];
  if (questions.length === 0) {
    return (
      <EmptyState
        title="Chưa có câu hỏi phù hợp"
        description="Vui lòng chọn một bài học hoặc chủ đề khác để bắt đầu nhé."
        actionLabel="Về Danh mục môn học"
        onAction={() => navigate('/subjects')}
      />
    );
  }

  const currentQuestion = questions[currentIdx];
  const currentAnswer = answers[currentQuestion.id];
  const isCurrentChecked = Boolean(checkedMap[currentQuestion.id]);
  const isCurrentCorrect = isCurrentChecked
    ? evaluateAnswer(currentQuestion, currentAnswer)
    : false;
  const isLast = currentIdx === questions.length - 1;

  const handleCheckCurrent = () => {
    setCheckedMap((prev) => ({ ...prev, [currentQuestion.id]: true }));
  };

  const handleFinishSession = () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    const durationSeconds = Math.max(5, Math.round((Date.now() - startedAt) / 1000));
    const graded = gradeAnswers(questions, answers);
    const attemptId = `att-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const subjectId: SubjectId | 'mixed' =
      lesson?.subjectId ??
      (new Set(questions.map((q) => q.subjectId)).size === 1 ? questions[0].subjectId : 'mixed');

    const xpEarned = 10 + graded.correctCount * 5;

    const attempt: Attempt = {
      id: attemptId,
      mode: sessionMode,
      title: sessionTitle,
      subjectId,
      lessonId: lesson?.id,
      difficultyFilter: selectedTier,
      startedAt: new Date(startedAt).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds,
      questionIds: questions.map((q) => q.id),
      answers: graded.answers,
      correctCount: graded.correctCount,
      totalCount: graded.totalCount,
      percentage: graded.percentage,
      wrongQuestionIds: graded.wrongQuestionIds,
      xpEarned,
    };

    submitAttempt(attempt);
    navigate(`/results/${attemptId}`);
  };

  const handleNext = () => {
    if (!isLast) {
      setCurrentIdx((idx) => idx + 1);
    } else {
      handleFinishSession();
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5 pb-14">
      {/* Top Runner Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            if (source.kind === 'lesson' && lesson) setSessionQuestions(null);
            else if (lesson) navigate(`/lesson/${lesson.id}`);
            else navigate('/');
          }}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>
            {source.kind === 'lesson' && lesson
              ? 'Chọn lại mức độ'
              : lesson
                ? 'Quay lại bài giảng'
                : 'Về Trang chủ'}
          </span>
        </button>

        {lesson && (
          <button
            type="button"
            onClick={() => navigate(`/lesson/${lesson.id}`)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700 bg-white border border-slate-200 px-3 py-1.5 rounded-xl hover:bg-slate-50 cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-sky-600" />
            <span>Xem lại bài giảng</span>
          </button>
        )}
      </div>

      {/* Progress Bar */}
      <div className="card-garden p-4 space-y-2">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-display font-extrabold text-slate-900 truncate">{sessionTitle}</span>
          <span className="font-black text-sky-700 shrink-0">
            Câu {currentIdx + 1} / {questions.length}
          </span>
        </div>
        <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-emerald-500 rounded-full transition-all"
            style={{ width: `${Math.round(((currentIdx + 1) / questions.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="card-garden p-5 sm:p-7 space-y-5">
        <QuestionRenderer
          key={currentQuestion.id}
          question={currentQuestion}
          value={currentAnswer}
          onChange={(val) => setAnswers((prev) => ({ ...prev, [currentQuestion.id]: val }))}
          disabled={isCurrentChecked}
          feedbackState={
            isCurrentChecked ? { checked: true, isCorrect: isCurrentCorrect } : undefined
          }
        />

        {/* Immediate Feedback Box */}
        {isCurrentChecked && (
          <div
            className={`p-4 sm:p-5 rounded-2xl border-2 space-y-2.5 ${
              isCurrentCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {currentQuestion.type === 'writing' ? (
              (() => {
                const rubricEval = evaluateWritingRubric(
                  currentQuestion,
                  typeof currentAnswer === 'string' ? currentAnswer : ''
                );
                return (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 font-display font-black text-base sm:text-lg">
                      {rubricEval.isPassed ? (
                        <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                      ) : (
                        <Sparkles className="w-6 h-6 text-orange-600 shrink-0" />
                      )}
                      <span>{rubricEval.summaryFeedback}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {rubricEval.criteria.map((c) => (
                        <div
                          key={c.key}
                          className={`p-3 rounded-xl border text-xs sm:text-sm ${
                            c.passed
                              ? 'bg-white/90 border-emerald-200 text-emerald-950'
                              : 'bg-white/90 border-amber-300 text-amber-950'
                          }`}
                        >
                          <p className="font-extrabold">
                            {c.passed ? '✓ ' : '! '}
                            {c.label}
                          </p>
                          <p className="text-slate-700 mt-0.5">{c.feedback}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()
            ) : (
              <div className="flex items-center gap-2 font-display font-black text-base sm:text-lg">
                {isCurrentCorrect ? (
                  <>
                    <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0" />
                    <span>Chính xác! Con làm rất tốt!</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-6 h-6 text-orange-600 shrink-0" />
                    <span>
                      Chưa đúng rồi, cùng xem cách làm nhé! Đáp án đúng:{' '}
                      <span className="underline">{formatCorrectAnswer(currentQuestion)}</span>
                    </span>
                  </>
                )}
              </div>
            )}

            <p className="text-sm sm:text-base leading-relaxed">{currentQuestion.explanation}</p>

            {currentQuestion.solutionSteps && currentQuestion.solutionSteps.length > 0 && (
              <div className="bg-white/90 rounded-xl p-3.5 border border-slate-200 space-y-1 text-sm">
                <p className="font-extrabold text-slate-900">Trình bày từng bước:</p>
                {currentQuestion.solutionSteps.map((step, idx) => (
                  <p key={idx} className="text-slate-800">
                    {step}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="text-xs text-slate-500">
            Nguồn chuẩn: {currentQuestion.sourceNote}
          </div>

          <div className="flex items-center gap-2.5">
            {!isCurrentChecked ? (
              <button
                type="button"
                disabled={!isQuestionAnswered(currentQuestion, currentAnswer)}
                onClick={handleCheckCurrent}
                className="btn-tactile px-6 py-3 rounded-2xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-display font-extrabold border border-sky-800 disabled:border-slate-400 cursor-pointer disabled:cursor-not-allowed"
              >
                Kiểm tra câu này
              </button>
            ) : (
              <button
                type="button"
                onClick={handleNext}
                className="btn-tactile inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-extrabold border border-emerald-800 cursor-pointer"
              >
                <span>{isLast ? 'Hoàn thành & Xem kết quả' : 'Câu tiếp theo'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
