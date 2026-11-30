import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, RefreshCw, Sparkles, X, XCircle } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { evaluateAnswer, evaluateWritingRubric, formatCorrectAnswer, isQuestionAnswered } from '../engine/grading';
import { generateSimilarQuestion } from '../engine/similarQuestions';
import { Question } from '../types/curriculum';
import { QuestionRenderer } from './QuestionRenderer';

function extractBaseQuestionId(simQuestionId: string): string {
  return simQuestionId.split('__sim_')[0];
}

export function SimilarQuestionModal({
  originalQuestion,
  onClose,
}: {
  originalQuestion: Question;
  onClose: () => void;
}) {
  const { markSimilarMastered } = useLearning();
  const seenBaseIdsRef = useRef<Set<string>>(new Set([originalQuestion.id]));
  const [simQuestion, setSimQuestion] = useState<Question>(() => {
    const initial = generateSimilarQuestion(originalQuestion, seenBaseIdsRef.current);
    seenBaseIdsRef.current.add(extractBaseQuestionId(initial.id));
    return initial;
  });
  const [answer, setAnswer] = useState<string | string[] | Record<string, string>>(() =>
    simQuestion.type === 'ordering' ? [...(simQuestion.orderingItems ?? [])] : ''
  );
  const [checked, setChecked] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleCheck = () => {
    const correct = evaluateAnswer(simQuestion, answer);
    setChecked(true);
    setIsCorrect(correct);
    if (correct) {
      markSimilarMastered(originalQuestion.id);
    }
  };

  const handleAnother = () => {
    const nextQ = generateSimilarQuestion(originalQuestion, seenBaseIdsRef.current);
    seenBaseIdsRef.current.add(extractBaseQuestionId(nextQ.id));
    setSimQuestion(nextQ);
    setAnswer(nextQ.type === 'ordering' ? [...(nextQ.orderingItems ?? [])] : '');
    setChecked(false);
    setIsCorrect(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="similar-modal-title"
    >
      <div className="bg-white border-2 border-sky-200 rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-orange-100 text-orange-700 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h2 id="similar-modal-title" className="font-display font-black text-lg sm:text-xl text-slate-900">
                Thử câu tương tự để hiểu chắc hơn
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Cùng dạng kiến thức "{originalQuestion.topicTag}" với số liệu hoặc tình huống mới.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ câu tương tự"
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="bg-slate-50 border-2 border-slate-200 rounded-2xl p-4 sm:p-5">
          <QuestionRenderer
            key={simQuestion.id}
            question={simQuestion}
            value={answer}
            onChange={setAnswer}
            disabled={checked}
            feedbackState={checked ? { checked: true, isCorrect } : undefined}
          />
        </div>

        {checked && (
          <div
            className={`p-4 rounded-2xl border-2 space-y-2 ${
              isCorrect
                ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                : 'bg-amber-50 border-amber-300 text-amber-950'
            }`}
          >
            {simQuestion.type === 'writing' ? (
              (() => {
                const rubricEval = evaluateWritingRubric(
                  simQuestion,
                  typeof answer === 'string' ? answer : ''
                );
                return (
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-2 font-display font-extrabold text-base">
                      {rubricEval.isPassed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <Sparkles className="w-5 h-5 text-orange-600 shrink-0" />
                      )}
                      <span>{rubricEval.summaryFeedback}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {rubricEval.criteria.map((c) => (
                        <div
                          key={c.key}
                          className={`p-2.5 rounded-xl border bg-white/90 ${
                            c.passed ? 'border-emerald-200 text-emerald-950' : 'border-amber-300 text-amber-950'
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
              <div className="flex items-center gap-2 font-display font-extrabold text-base">
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <span>Tuyệt vời! Con đã hiểu cách làm dạng bài này (+10 XP).</span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-orange-600" />
                    <span>
                      Chưa chính xác rồi! Đáp án đúng là:{' '}
                      <span className="underline">{formatCorrectAnswer(simQuestion)}</span>
                    </span>
                  </>
                )}
              </div>
            )}
            <p className="text-sm leading-relaxed">{simQuestion.explanation}</p>
            {simQuestion.solutionSteps && simQuestion.solutionSteps.length > 0 && (
              <div className="bg-white/80 rounded-xl p-3 border border-slate-200 space-y-1 text-sm">
                <p className="font-bold text-slate-800">Các bước giải:</p>
                {simQuestion.solutionSteps.map((step, idx) => (
                  <p key={idx} className="text-slate-700">
                    {step}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            onClick={handleAnother}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Đổi câu tương tự khác</span>
          </button>

          <div className="flex items-center gap-2.5">
            {!checked ? (
              <button
                type="button"
                disabled={!isQuestionAnswered(simQuestion, answer)}
                onClick={handleCheck}
                className="btn-tactile px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold border border-emerald-800 disabled:border-slate-400 cursor-pointer disabled:cursor-not-allowed"
              >
                Kiểm tra đáp án
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold border border-sky-800 cursor-pointer"
              >
                Xong, quay lại bài chữa
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
