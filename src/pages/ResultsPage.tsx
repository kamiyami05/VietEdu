import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Eye,
  RotateCcw,
  Sparkles,
  ThumbsUp,
  XCircle,
} from 'lucide-react';
import { QUESTION_BY_ID } from '../data';
import { useLearning } from '../context/LearningContext';
import { evaluateWritingRubric, formatCorrectAnswer, formatUserAnswer } from '../engine/grading';
import { Question } from '../types/curriculum';
import { EmptyState } from '../components/EmptyState';
import { Mascot } from '../components/Mascot';
import { SimilarQuestionModal } from '../components/SimilarQuestionModal';

export function ResultsPage({ attemptId }: { attemptId: string }) {
  const { progress, navigate } = useLearning();
  const [showAllSolutions, setShowAllSolutions] = useState(true);
  const [similarModalQuestion, setSimilarModalQuestion] = useState<Question | null>(null);

  const attempt = useMemo(() => {
    if (attemptId === 'latest') {
      return progress.attempts[0];
    }
    return progress.attempts.find((a) => a.id === attemptId);
  }, [progress.attempts, attemptId]);

  if (!attempt) {
    return (
      <EmptyState
        title="Không tìm thấy kết quả bài làm"
        description="Có thể dữ liệu bài làm này đã được xóa hoặc chưa lưu. Con hãy quay lại làm một lượt luyện tập mới nhé!"
        actionLabel="Về Trang chủ"
        onAction={() => navigate('/')}
      />
    );
  }

  const wrongCount = attempt.totalCount - attempt.correctCount;
  const answerDetails = attempt.answers
    .map((ans) => ({
      ans,
      question: QUESTION_BY_ID[ans.questionId],
    }))
    .filter((item): item is { ans: (typeof attempt.answers)[number]; question: Question } =>
      Boolean(item.question)
    );

  // Group knowledge topics done well vs needing review
  const topicPerf = new Map<string, { total: number; correct: number }>();
  for (const { ans, question } of answerDetails) {
    const cur = topicPerf.get(question.topicTag) ?? { total: 0, correct: 0 };
    cur.total += 1;
    if (ans.isCorrect) cur.correct += 1;
    topicPerf.set(question.topicTag, cur);
  }

  const strongTopics: string[] = [];
  const reviewTopics: string[] = [];
  for (const [tag, stats] of topicPerf.entries()) {
    if (stats.correct === stats.total) strongTopics.push(tag);
    else reviewTopics.push(tag);
  }

  const mascotMessage =
    attempt.percentage >= 85
      ? `Xuất sắc quá! Con đạt ${attempt.percentage}% và nhận được +${attempt.xpEarned} XP!`
      : attempt.percentage >= 60
        ? `Rất cố gắng! Con đạt ${attempt.percentage}%. Hãy xem lại các câu nhầm để hiểu chắc hơn nhé!`
        : `Đừng buồn nha! Mỗi lần chữa bài và bấm "Thử câu tương tự" là một bước tiến bộ lớn đấy!`;

  const retryPath =
    attempt.mode === 'topic-quiz' && attempt.lessonId
      ? `/topic-quiz/${attempt.lessonId}`
      : attempt.lessonId
        ? `/practice/${attempt.lessonId}${
            attempt.difficultyFilter && attempt.difficultyFilter !== 'all'
              ? `?level=${attempt.difficultyFilter}`
              : ''
          }`
        : attempt.mode === 'quick-sprint'
          ? `/quick-practice${attempt.subjectId !== 'mixed' ? `?subject=${attempt.subjectId}` : ''}`
          : attempt.mode === 'weak-review'
            ? '/review-mistakes'
            : '/tests';

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-14">
      {/* Top summary card */}
      <section className="card-garden p-5 sm:p-8 space-y-6 bg-gradient-to-br from-sky-50 via-white to-emerald-50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Kết quả &amp; Chữa bài chi tiết</span>
            </span>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900">
              {attempt.title}
            </h1>
          </div>
          <Mascot
            mood={attempt.percentage >= 75 ? 'cheering' : 'encouraging'}
            size={76}
            message={mascotMessage}
          />
        </div>

        {/* Core metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white rounded-2xl border-2 border-emerald-200 p-4 text-center">
            <div className="font-display font-black text-2xl sm:text-3xl text-emerald-700">
              {attempt.correctCount}/{attempt.totalCount}
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-600">Số câu đúng</p>
          </div>
          <div className="bg-white rounded-2xl border-2 border-sky-200 p-4 text-center">
            <div className="font-display font-black text-2xl sm:text-3xl text-sky-700">
              {attempt.percentage}%
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-600">Tỷ lệ trả lời đúng</p>
          </div>
          <div className="bg-white rounded-2xl border-2 border-amber-200 p-4 text-center">
            <div className="font-display font-black text-2xl sm:text-3xl text-amber-700">
              {wrongCount}
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-600">Số câu cần ôn lại</p>
          </div>
          <div className="bg-white rounded-2xl border-2 border-orange-200 p-4 text-center">
            <div className="font-display font-black text-2xl sm:text-3xl text-orange-600">
              +{attempt.xpEarned} XP
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-600">Điểm kinh nghiệm</p>
          </div>
        </div>

        {/* Strengths & Needs review */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-emerald-200 p-4 space-y-2">
            <h2 className="font-display font-extrabold text-base text-emerald-900 flex items-center gap-1.5">
              <ThumbsUp className="w-4 h-4 text-emerald-600" />
              <span>Kiến thức đã làm tốt</span>
            </h2>
            {strongTopics.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {strongTopics.map((t) => (
                  <span
                    key={t}
                    className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900"
                  >
                    ✓ {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600">
                Con cần ôn thêm các nội dung bên cạnh để nắm chắc kiến thức hơn nhé.
              </p>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-amber-200 p-4 space-y-2">
            <h2 className="font-display font-extrabold text-base text-amber-950 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-orange-600" />
              <span>Kiến thức cần luyện thêm</span>
            </h2>
            {reviewTopics.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {reviewTopics.map((t) => (
                  <span
                    key={t}
                    className="text-xs font-bold px-2.5 py-1 rounded-full bg-amber-100 text-amber-950"
                  >
                    ! {t}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-sm text-emerald-800 font-semibold">
                Tuyệt vời! Con đã trả lời đúng tất cả các chủ đề trong lượt này.
              </p>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={() => setShowAllSolutions((v) => !v)}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm border border-sky-800 cursor-pointer"
          >
            <Eye className="w-4 h-4" />
            <span>{showAllSolutions ? 'Thu gọn lời giải' : 'Xem lời giải chi tiết'}</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(retryPath)}
            className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm border border-orange-800 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm lại bài</span>
          </button>

          {attempt.lessonId ? (
            <button
              type="button"
              onClick={() => navigate(`/lesson/${attempt.lessonId}`)}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 cursor-pointer"
            >
              <BookOpen className="w-4 h-4 text-sky-600" />
              <span>Quay lại bài học</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border-2 border-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Về Trang chủ</span>
            </button>
          )}
        </div>
      </section>

      {/* Detailed Question-by-Question Review */}
      {showAllSolutions && (
        <section className="space-y-4">
          <h2 className="font-display font-black text-xl text-slate-900">
            Chữa bài từng câu ({answerDetails.length} câu)
          </h2>

          <div className="space-y-4">
            {answerDetails.map(({ ans, question }, idx) => {
              const masteredSimilar = progress.masteredSimilarIds.includes(question.id);
              return (
                <article
                  key={`${question.id}-${idx}`}
                  className={`card-garden p-5 space-y-3 ${
                    ans.isCorrect ? 'border-emerald-200' : 'border-amber-300 bg-amber-50/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {ans.isCorrect ? (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Câu {idx + 1}: Đúng</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-rose-100 text-rose-900">
                          <XCircle className="w-4 h-4" />
                          <span>Câu {idx + 1}: Cần ôn lại</span>
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-600">{question.topicTag}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSimilarModalQuestion(question)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-orange-100 hover:bg-orange-200 text-orange-950 font-extrabold text-xs sm:text-sm cursor-pointer"
                    >
                      <Sparkles className="w-4 h-4 text-orange-600" />
                      <span>
                        {masteredSimilar ? 'Thử lại câu tương tự ✓' : 'Thử câu tương tự'}
                      </span>
                    </button>
                  </div>

                  <p className="font-bold text-slate-900 text-base">{question.prompt}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm">
                    <div className="p-3 rounded-xl bg-white border border-slate-200">
                      <span className="text-xs font-bold text-slate-500 block">Câu trả lời của con:</span>
                      <span
                        className={`font-bold ${
                          ans.isCorrect ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {formatUserAnswer(question, ans.userAnswer)}
                      </span>
                    </div>
                    <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200">
                      <span className="text-xs font-bold text-emerald-800 block">
                        {question.type === 'writing' ? 'Đoạn văn tham khảo gợi ý:' : 'Đáp án đúng:'}
                      </span>
                      <span className="font-bold text-emerald-950">
                        {question.type === 'writing' && question.writingGuide
                          ? question.writingGuide.sampleParagraph
                          : formatCorrectAnswer(question)}
                      </span>
                    </div>
                  </div>

                  {question.type === 'writing' && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {evaluateWritingRubric(
                        question,
                        typeof ans.userAnswer === 'string' ? ans.userAnswer : ''
                      ).criteria.map((c) => (
                        <div
                          key={c.key}
                          className={`p-2.5 rounded-xl border ${
                            c.passed
                              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                              : 'bg-amber-50 border-amber-200 text-amber-950'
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
                  )}

                  <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-1.5 text-sm">
                    <p className="font-bold text-slate-900">💡 Giải thích:</p>
                    <p className="text-slate-700 leading-relaxed">{question.explanation}</p>
                    {question.solutionSteps && question.solutionSteps.length > 0 && (
                      <div className="pt-1.5 space-y-1 border-t border-slate-100">
                        <p className="font-extrabold text-sky-900">Các bước tính chi tiết:</p>
                        {question.solutionSteps.map((st, sIdx) => (
                          <p key={sIdx} className="text-slate-800">
                            {st}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {similarModalQuestion && (
        <SimilarQuestionModal
          originalQuestion={similarModalQuestion}
          onClose={() => setSimilarModalQuestion(null)}
        />
      )}
    </div>
  );
}
