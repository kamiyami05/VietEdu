import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Flag,
  Info,
  Play,
  Send,
} from 'lucide-react';
import { getUnitsBySubject } from '../data';
import { SUBJECTS } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import { gradeAnswers, isQuestionAnswered } from '../engine/grading';
import { TestConfig, buildPeriodicTest, getCandidateQuestionsForTest } from '../engine/testBuilder';
import { Attempt, AttemptMode, Question, Semester, SubjectId } from '../types/curriculum';
import { QuestionRenderer } from '../components/QuestionRenderer';

type TestPresetMode = Extract<
  AttemptMode,
  'diagnostic' | 'comprehensive' | 'midterm' | 'final' | 'custom-test'
>;

const TEST_PRESETS: Array<{
  mode: TestPresetMode;
  title: string;
  description: string;
  defaultDuration: number;
  defaultCount: number;
  defaultSemester: Semester | 'all';
}> = [
  {
    mode: 'diagnostic',
    title: 'Kiểm tra đầu vào',
    description: 'Đánh giá nhanh kiến thức nền tảng Toán, Tiếng Việt, Tiếng Anh lớp 3.',
    defaultDuration: 15,
    defaultCount: 20,
    defaultSemester: 'all',
  },
  {
    mode: 'comprehensive',
    title: 'Luyện tập tổng hợp',
    description: 'Tổng hợp nhiều chủ đề và mức độ từ Nhận biết đến Thử thách.',
    defaultDuration: 20,
    defaultCount: 30,
    defaultSemester: 'all',
  },
  {
    mode: 'midterm',
    title: 'Ôn tập giữa kỳ',
    description: 'Ôn tập trọng tâm nửa đầu Học kì 1 hoặc Học kì 2.',
    defaultDuration: 25,
    defaultCount: 30,
    defaultSemester: 'hk1',
  },
  {
    mode: 'final',
    title: 'Ôn tập cuối kỳ',
    description: 'Tổng ôn cuối Học kì 1 hoặc cuối năm học với đầy đủ dạng bài.',
    defaultDuration: 35,
    defaultCount: 40,
    defaultSemester: 'hk2',
  },
  {
    mode: 'custom-test',
    title: 'Kiểm tra theo môn / chủ đề',
    description: 'Phụ huynh tự chọn môn, chủ đề cụ thể, số câu và thời gian làm bài.',
    defaultDuration: 15,
    defaultCount: 20,
    defaultSemester: 'all',
  },
];

export function TestsPage() {
  const { navigate, submitAttempt } = useLearning();

  const [mode, setMode] = useState<TestPresetMode>('diagnostic');
  const [subjectId, setSubjectId] = useState<SubjectId | 'mixed'>('mixed');
  const [semester, setSemester] = useState<Semester | 'all'>('all');
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([]);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [durationMinutes, setDurationMinutes] = useState<number>(15);

  // Active test state
  const [activeQuestions, setActiveQuestions] = useState<Question[] | null>(null);
  const [activeTitle, setActiveTitle] = useState('');
  const [buildNote, setBuildNote] = useState('');
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string | string[] | Record<string, string>>>({});
  const [touchedOrderingIds, setTouchedOrderingIds] = useState<Record<string, boolean>>({});
  const [confirmExitTest, setConfirmExitTest] = useState(false);
  const [flaggedIds, setFlaggedIds] = useState<Record<string, boolean>>({});
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState<number>(0);
  const submittedTestRef = useRef(false);

  const subjectUnits = useMemo(
    () => (subjectId === 'mixed' ? [] : getUnitsBySubject(subjectId)),
    [subjectId]
  );

  const availablePoolCount = useMemo(() => {
    return getCandidateQuestionsForTest({
      mode,
      subjectId,
      semester,
      unitIds: selectedUnitIds.length > 0 ? selectedUnitIds : undefined,
    }).length;
  }, [mode, subjectId, semester, selectedUnitIds]);

  const handleSelectPreset = (preset: (typeof TEST_PRESETS)[number]) => {
    setMode(preset.mode);
    setDurationMinutes(preset.defaultDuration);
    setQuestionCount(preset.defaultCount);
    setSemester(preset.defaultSemester);
    if (preset.mode === 'custom-test' && subjectId === 'mixed') {
      setSubjectId('toan');
    }
    setSelectedUnitIds([]);
  };

  const handleToggleUnit = (unitId: string) => {
    setSelectedUnitIds((prev) =>
      prev.includes(unitId) ? prev.filter((id) => id !== unitId) : [...prev, unitId]
    );
  };

  const handleStartTest = () => {
    const presetTitle = TEST_PRESETS.find((p) => p.mode === mode)?.title ?? 'Bài kiểm tra';
    const subjLabel =
      subjectId === 'mixed'
        ? 'Tổng hợp 3 môn trọng tâm'
        : SUBJECTS.find((s) => s.id === subjectId)?.shortName ?? '';

    const config: TestConfig = {
      mode,
      title: `${presetTitle} – ${subjLabel}`,
      subjectId,
      semester,
      unitIds: selectedUnitIds.length > 0 ? selectedUnitIds : undefined,
      questionCount,
      durationMinutes,
    };

    const { questions, note } = buildPeriodicTest(config);
    if (questions.length === 0) return;

    const initAnswers: Record<string, string | string[] | Record<string, string>> = {};
    for (const q of questions) {
      if (q.type === 'ordering' && q.orderingItems) {
        initAnswers[q.id] = [...q.orderingItems];
      }
    }

    submittedTestRef.current = false;
    setActiveTitle(config.title);
    setBuildNote(note);
    setActiveQuestions(questions);
    setAnswers(initAnswers);
    setTouchedOrderingIds({});
    setConfirmExitTest(false);
    setFlaggedIds({});
    setCurrentIdx(0);
    setStartedAt(Date.now());
    setSecondsLeft(durationMinutes > 0 ? durationMinutes * 60 : null);
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSubmitTest = () => {
    if (!activeQuestions || submittedTestRef.current) return;
    submittedTestRef.current = true;
    const durationSeconds = Math.max(10, Math.round((Date.now() - startedAt) / 1000));
    const graded = gradeAnswers(activeQuestions, answers);
    const attemptId = `test-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

    const attempt: Attempt = {
      id: attemptId,
      mode,
      title: activeTitle,
      subjectId,
      startedAt: new Date(startedAt).toISOString(),
      completedAt: new Date().toISOString(),
      durationSeconds,
      questionIds: activeQuestions.map((q) => q.id),
      answers: graded.answers,
      correctCount: graded.correctCount,
      totalCount: graded.totalCount,
      percentage: graded.percentage,
      wrongQuestionIds: graded.wrongQuestionIds,
      xpEarned: 15 + graded.correctCount * 5,
    };

    submitAttempt(attempt);
    setActiveQuestions(null);
    navigate(`/results/${attemptId}`);
  };

  const submitTestRef = useRef(handleSubmitTest);
  submitTestRef.current = handleSubmitTest;

  // Gentle countdown timer during timed test
  const hasActiveTimer = Boolean(activeQuestions && secondsLeft !== null);
  useEffect(() => {
    if (!hasActiveTimer) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s !== null ? Math.max(0, s - 1) : null));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [hasActiveTimer]);

  useEffect(() => {
    if (activeQuestions && secondsLeft === 0) {
      submitTestRef.current();
    }
  }, [activeQuestions, secondsLeft]);

  const formatClock = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  // Active Test Runner UI
  if (activeQuestions) {
    const q = activeQuestions[currentIdx];
    const isItemAnsweredForGrid = (item: Question) =>
      item.type === 'ordering'
        ? Boolean(touchedOrderingIds[item.id])
        : isQuestionAnswered(item, answers[item.id]);
    const answeredCount = activeQuestions.filter(isItemAnsweredForGrid).length;

    return (
      <div className="max-w-5xl mx-auto space-y-5 pb-14">
        {/* Test Top Bar */}
        <div className="card-garden p-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-xs font-extrabold text-sky-700 block">Đề luyện tập tự biên soạn</span>
            <h1 className="font-display font-black text-lg sm:text-xl text-slate-900">{activeTitle}</h1>
          </div>

          <div className="flex items-center gap-3">
            {secondsLeft !== null && (
              <div
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-display font-black text-sm border-2 ${
                  secondsLeft < 60
                    ? 'bg-orange-50 border-orange-300 text-orange-800'
                    : 'bg-sky-50 border-sky-200 text-sky-900'
                }`}
              >
                <Clock className="w-4 h-4" />
                <span>{formatClock(secondsLeft)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={handleSubmitTest}
              className="btn-tactile inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm border border-emerald-800 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Nộp bài ({answeredCount}/{activeQuestions.length})</span>
            </button>
          </div>
        </div>

        {buildNote && (
          <p className="text-xs text-slate-600 px-1 flex items-center gap-1.5">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>{buildNote}</span>
          </p>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Question Area */}
          <div className="lg:col-span-8 card-garden p-5 sm:p-7 space-y-5">
            <div className="flex items-center justify-between">
              <span className="font-display font-black text-sky-800">
                Câu {currentIdx + 1} / {activeQuestions.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  setFlaggedIds((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                }
                className={`inline-flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl border cursor-pointer ${
                  flaggedIds[q.id]
                    ? 'bg-amber-100 border-amber-300 text-amber-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>{flaggedIds[q.id] ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}</span>
              </button>
            </div>

            <QuestionRenderer
              key={q.id}
              question={q}
              value={answers[q.id]}
              onChange={(val) => {
                setAnswers((prev) => ({ ...prev, [q.id]: val }));
                if (q.type === 'ordering') {
                  setTouchedOrderingIds((prev) => ({ ...prev, [q.id]: true }));
                }
              }}
            />

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-100">
              <button
                type="button"
                disabled={currentIdx === 0}
                onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                className="px-4 py-2.5 rounded-xl border-2 border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 font-bold text-sm cursor-pointer disabled:cursor-not-allowed"
              >
                ← Câu trước
              </button>

              {currentIdx < activeQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={() => setCurrentIdx((i) => i + 1)}
                  className="btn-tactile px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-sm border border-sky-800 cursor-pointer"
                >
                  Câu tiếp theo →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitTest}
                  className="btn-tactile px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm border border-emerald-800 cursor-pointer"
                >
                  Hoàn thành &amp; Chấm điểm
                </button>
              )}
            </div>
          </div>

          {/* Question Navigator Grid */}
          <div className="lg:col-span-4 card-garden p-5 space-y-4 h-fit lg:sticky lg:top-20">
            <h2 className="font-display font-extrabold text-base text-slate-900">
              Bảng câu hỏi ({answeredCount}/{activeQuestions.length} đã làm)
            </h2>
            <div className="grid grid-cols-5 gap-2">
              {activeQuestions.map((item, idx) => {
                const done = isItemAnsweredForGrid(item);
                const flagged = Boolean(flaggedIds[item.id]);
                const isCurrent = idx === currentIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setCurrentIdx(idx)}
                    className={`h-10 rounded-xl font-display font-extrabold text-sm border-2 transition-all cursor-pointer relative ${
                      isCurrent
                        ? 'border-slate-900 ring-2 ring-sky-300 bg-sky-600 text-white'
                        : done
                          ? 'bg-emerald-100 border-emerald-400 text-emerald-950'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50'
                    }`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span
                        className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-orange-500 border border-white"
                        aria-label="Đã đánh dấu"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="text-xs text-slate-600 space-y-1 pt-2 border-t border-slate-100">
              <p className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded bg-emerald-100 border border-emerald-400 inline-block" />
                <span>Đã chọn câu trả lời</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-full bg-orange-500 inline-block" />
                <span>Đánh dấu cần kiểm tra lại</span>
              </p>
            </div>
            {!confirmExitTest ? (
              <button
                type="button"
                onClick={() => {
                  if (answeredCount > 0) setConfirmExitTest(true);
                  else setActiveQuestions(null);
                }}
                className="w-full py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Thoát về chọn đề
              </button>
            ) : (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2 text-center">
                <p className="text-xs font-bold text-amber-950">Thoát đề khi chưa nộp bài?</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmExitTest(false);
                      setActiveQuestions(null);
                    }}
                    className="flex-1 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Đồng ý thoát
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmExitTest(false)}
                    className="flex-1 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold cursor-pointer"
                  >
                    Làm tiếp
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Test Configuration Screen
  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-14">
      <div className="space-y-2">
        <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 flex items-center gap-2.5">
          <ClipboardCheck className="w-7 h-7 text-sky-600" />
          <span>Kiểm tra định kỳ &amp; Đề luyện tập</span>
        </h1>
        <p className="text-slate-600">
          Phụ huynh và học sinh có thể chọn bài kiểm tra đầu vào, ôn tập giữa kỳ, cuối kỳ hoặc tự
          tùy chỉnh môn học, chủ đề, thời lượng và số câu.
        </p>
      </div>

      {/* Honest curriculum disclaimer */}
      <div className="p-4 rounded-2xl bg-sky-50 border-2 border-sky-200 flex items-start gap-3 text-sm text-sky-950">
        <AlertCircle className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
        <p>
          <strong>Lưu ý minh bạch:</strong> Toàn bộ đề kiểm tra tại đây là{' '}
          <strong>đề luyện tập do Vườn Tri Thức Lớp 3 tự biên soạn</strong> bám sát yêu cầu cần đạt
          Chương trình GDPT 2018 &amp; bộ sách Kết nối tri thức với cuộc sống, không phải đề thi chính
          thức của Bộ Giáo dục và Đào tạo.
        </p>
      </div>

      {/* 5 Test Presets */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {TEST_PRESETS.map((preset) => {
          const active = mode === preset.mode;
          return (
            <button
              key={preset.mode}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`p-4 rounded-2xl border-2 text-left transition-all flex flex-col justify-between gap-2 cursor-pointer ${
                active
                  ? 'bg-sky-600 border-sky-800 text-white shadow-sm'
                  : 'bg-white border-slate-200 hover:border-sky-300 text-slate-800'
              }`}
            >
              <h2 className="font-display font-black text-base">{preset.title}</h2>
              <p className={`text-xs leading-relaxed ${active ? 'text-sky-50' : 'text-slate-600'}`}>
                {preset.description}
              </p>
            </button>
          );
        })}
      </section>

      {/* Parent/Student Configurator */}
      <section className="card-garden p-5 sm:p-7 space-y-5">
        <h2 className="font-display font-black text-xl text-slate-900">
          Tùy chỉnh phạm vi, thời lượng &amp; số câu
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Subject */}
          <div className="space-y-1.5">
            <label htmlFor="test-subject" className="block text-sm font-bold text-slate-700">
              Môn học kiểm tra
            </label>
            <select
              id="test-subject"
              value={subjectId}
              onChange={(e) => {
                setSubjectId(e.target.value as SubjectId | 'mixed');
                setSelectedUnitIds([]);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-semibold text-sm text-slate-900"
            >
              <option value="mixed">Tổng hợp 3 môn trọng tâm (Toán – TV – TA)</option>
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Semester */}
          <div className="space-y-1.5">
            <label htmlFor="test-semester" className="block text-sm font-bold text-slate-700">
              Phạm vi học kì
            </label>
            <select
              id="test-semester"
              value={semester}
              onChange={(e) => setSemester(e.target.value as Semester | 'all')}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-semibold text-sm text-slate-900"
            >
              <option value="all">Cả năm lớp 3</option>
              <option value="hk1">Học kì 1</option>
              <option value="hk2">Học kì 2</option>
            </select>
          </div>

          {/* Question count */}
          <div className="space-y-1.5">
            <label htmlFor="test-count" className="block text-sm font-bold text-slate-700">
              Số câu hỏi
            </label>
            <select
              id="test-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-semibold text-sm text-slate-900"
            >
              {[10, 20, 30, 40, 50].map((n) => (
                <option key={n} value={n}>
                  {n} câu hỏi
                </option>
              ))}
            </select>
          </div>

          {/* Duration */}
          <div className="space-y-1.5">
            <label htmlFor="test-duration" className="block text-sm font-bold text-slate-700">
              Thời lượng làm bài
            </label>
            <select
              id="test-duration"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-slate-200 bg-slate-50 font-semibold text-sm text-slate-900"
            >
              <option value={0}>Không giới hạn thời gian</option>
              <option value={10}>10 phút</option>
              <option value={15}>15 phút</option>
              <option value={25}>25 phút</option>
              <option value={35}>35 phút</option>
            </select>
          </div>
        </div>

        {/* Specific Topics selection when a single subject is chosen */}
        {subjectUnits.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-slate-700">
                Chọn chủ đề cụ thể (bỏ trống để lấy toàn bộ môn):
              </span>
              {selectedUnitIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setSelectedUnitIds([])}
                  className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  Chọn lại tất cả
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {subjectUnits.map((u) => {
                const picked = selectedUnitIds.includes(u.id);
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleToggleUnit(u.id)}
                    className={`text-xs font-bold px-3 py-1.5 rounded-xl border-2 inline-flex items-center gap-1.5 cursor-pointer ${
                      picked
                        ? 'bg-emerald-100 border-emerald-500 text-emerald-950'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300'
                    }`}
                  >
                    {picked && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />}
                    <span>{u.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
          <div className="text-sm text-slate-600">
            Ngân hàng phù hợp hiện có:{' '}
            <strong className="text-slate-900">{availablePoolCount} câu hỏi</strong>{' '}
            (sẽ lấy tối đa {Math.min(questionCount, availablePoolCount)} câu).
          </div>

          <button
            type="button"
            disabled={availablePoolCount === 0}
            onClick={handleStartTest}
            className="btn-tactile inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 disabled:bg-slate-300 text-white font-display font-black text-base border border-orange-800 cursor-pointer disabled:cursor-not-allowed"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Bắt đầu làm bài kiểm tra</span>
          </button>
        </div>
      </section>
    </div>
  );
}
