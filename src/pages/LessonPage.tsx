import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Lightbulb,
  Play,
  Sparkles,
  Target,
  Volume2,
  XCircle,
} from 'lucide-react';
import { LESSON_BY_ID, getLessonsBySubject, getQuestionsByLesson } from '../data';
import { SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import { EmptyState } from '../components/EmptyState';
import { speakPhrase } from '../components/QuestionRenderer';
import { DiagramRenderer } from '../components/VisualDiagrams';

export function LessonPage({ lessonId }: { lessonId: string }) {
  const { progress, navigate, markLessonViewed, markLessonCompleted } = useLearning();
  const lesson = LESSON_BY_ID[lessonId];

  const [quickAnswers, setQuickAnswers] = useState<Record<string, number>>({});
  const [quickChecked, setQuickChecked] = useState<Record<string, boolean>>({});
  const [justCompletedBanner, setJustCompletedBanner] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  useEffect(() => {
    if (lesson) {
      markLessonViewed(lesson.id);
      setQuickAnswers({});
      setQuickChecked({});
      setJustCompletedBanner(false);
      setAudioNotice(null);
    }
  }, [lessonId, lesson, markLessonViewed]);

  if (!lesson) {
    return (
      <EmptyState
        title="Không tìm thấy bài học này"
        description="Bài học con tìm có thể đã chuyển vị trí. Hãy quay lại danh mục môn học để chọn bài nhé!"
        actionLabel="Về Danh mục môn học"
        onAction={() => navigate('/subjects')}
      />
    );
  }

  const subject = SUBJECT_MAP[lesson.subjectId];
  const subjectLessons = getLessonsBySubject(lesson.subjectId);
  const currentIndex = subjectLessons.findIndex((l) => l.id === lesson.id);
  const prevLesson = currentIndex > 0 ? subjectLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < subjectLessons.length - 1
      ? subjectLessons[currentIndex + 1]
      : null;

  const isCompleted = progress.completedLessonIds.includes(lesson.id);
  const practiceCount = getQuestionsByLesson(lesson.id).length;

  const handlePlayAudio = (text: string, lang: 'en-US' | 'vi-VN') => {
    const ok = speakPhrase(text, lang);
    if (!ok) {
      setAudioNotice('Trình duyệt hiện tại chưa hỗ trợ đọc giọng nói tự động. Con có thể đọc thầm theo nội dung bài học nhé!');
    } else {
      setAudioNotice(null);
    }
  };

  const handleMarkComplete = () => {
    markLessonCompleted(lesson.id);
    setJustCompletedBanner(true);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-14">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(`/subjects/${subject.id}`)}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-sky-700 hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại {subject.name}</span>
        </button>

        <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-slate-100 text-slate-700">
          Bài {lesson.order}/{subjectLessons.length} • ~{lesson.estimatedMinutes} phút
        </span>
      </div>

      {/* 1. Lesson Header & 2. Learning Objectives */}
      <section className={`card-garden p-5 sm:p-7 space-y-4 ${subject.bgSoft} ${subject.borderSoft}`}>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-extrabold px-3 py-1 rounded-full ${subject.badgeBg}`}>
            {subject.shortName}
          </span>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-white text-slate-700 border border-slate-200">
            {lesson.skill}
          </span>
          {isCompleted && (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1 rounded-full bg-emerald-100 text-emerald-900">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Đã học xong bài này</span>
            </span>
          )}
        </div>

        <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 leading-tight">
          {lesson.title}
        </h1>

        <div className="bg-white/90 rounded-2xl p-4 border border-slate-200 space-y-2">
          <h2 className="font-display font-extrabold text-sm sm:text-base text-slate-900 flex items-center gap-2">
            <Target className="w-4 h-4 text-orange-600" />
            <span>Mục tiêu học tập (Sau bài này con sẽ biết):</span>
          </h2>
          <ul className="space-y-1.5 text-sm sm:text-base text-slate-700">
            {lesson.objectives.map((obj, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="text-emerald-600 font-bold">✓</span>
                <span>{obj}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* 3. Chunked Knowledge Explanation */}
      <section className="space-y-3">
        <h2 className="font-display font-black text-xl text-slate-900">Kiến thức trọng tâm</h2>
        <div className="grid grid-cols-1 gap-3.5">
          {lesson.knowledgeChunks.map((chunk, idx) => (
            <div key={idx} className="card-garden p-5 space-y-2 bg-white">
              <h3 className="font-display font-extrabold text-lg text-sky-900">{chunk.title}</h3>
              <p className="text-slate-700 leading-relaxed">{chunk.body}</p>
              {chunk.highlight && (
                <div className="mt-2 p-3 rounded-xl bg-sky-50 border border-sky-200 text-sm font-semibold text-sky-950">
                  💡 {chunk.highlight}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Optional English Vocabulary Table with Speech Button */}
      {lesson.vocabList && lesson.vocabList.length > 0 && (
        <section className="card-garden p-5 sm:p-6 space-y-3">
          <h2 className="font-display font-black text-xl text-violet-950">
            Từ vựng &amp; Mẫu câu cần nhớ
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {lesson.vocabList.map((v, idx) => (
              <div
                key={idx}
                className="p-3.5 rounded-2xl bg-violet-50/60 border border-violet-200 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-display font-black text-base text-violet-950">{v.term}</span>
                    {v.pronunciation && (
                      <span className="text-xs text-slate-500 ml-2">{v.pronunciation}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handlePlayAudio(v.term.replace(/\//g, ','), 'en-US')}
                    aria-label={`Nghe phát âm ${v.term}`}
                    className="p-1.5 rounded-lg bg-white border border-violet-200 hover:bg-violet-100 text-violet-800 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-sm font-bold text-slate-800">Nghĩa: {v.meaningVi}</p>
                <p className="text-xs text-slate-600">
                  Ví dụ: <em>{v.example}</em> ({v.exampleVi})
                </p>
              </div>
            ))}
          </div>
          {audioNotice && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {audioNotice}
            </p>
          )}
        </section>
      )}

      {/* 5. Optional Visual Diagram */}
      {lesson.diagram && (
        <section className="card-garden p-5">
          <h2 className="font-display font-black text-lg text-slate-900 mb-1">
            Hình ảnh &amp; Sơ đồ minh họa
          </h2>
          <DiagramRenderer spec={lesson.diagram} />
        </section>
      )}

      {/* 4. Step-by-step Worked Examples */}
      <section className="space-y-3">
        <h2 className="font-display font-black text-xl text-slate-900">Ví dụ minh họa từng bước</h2>
        <div className="space-y-4">
          {lesson.examples.map((ex, idx) => (
            <div key={idx} className="notebook-paper border-2 border-amber-200 rounded-3xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display font-extrabold text-lg text-amber-950">{ex.title}</h3>
                {ex.audioText && (
                  <button
                    type="button"
                    onClick={() =>
                      handlePlayAudio(
                        ex.audioText!,
                        lesson.subjectId === 'tieng-anh' ? 'en-US' : 'vi-VN'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 text-xs font-bold cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                    <span>Nghe mẫu câu</span>
                  </button>
                )}
              </div>
              <p className="font-semibold text-slate-800">{ex.problem}</p>
              <div className="space-y-2 bg-white/90 rounded-2xl p-4 border border-amber-200">
                {ex.steps.map((step, sIdx) => (
                  <div key={sIdx} className="flex items-start gap-2.5 text-sm sm:text-base text-slate-800">
                    <span className="w-6 h-6 rounded-full bg-orange-100 text-orange-800 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                      {sIdx + 1}
                    </span>
                    <span>{step}</span>
                  </div>
                ))}
              </div>
              <p className="text-sm font-extrabold text-emerald-800">👉 {ex.conclusion}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. "Con cần nhớ" Box */}
      <section className="rounded-3xl bg-emerald-50 border-2 border-emerald-300 p-5 sm:p-6 space-y-3">
        <h2 className="font-display font-black text-xl text-emerald-950 flex items-center gap-2">
          <BookmarkCheck className="w-6 h-6 text-emerald-700" />
          <span>Con cần nhớ</span>
        </h2>
        <ul className="space-y-2">
          {lesson.rememberPoints.map((pt, idx) => (
            <li key={idx} className="flex items-start gap-2.5 text-emerald-950 font-semibold">
              <span className="text-emerald-600 font-black">★</span>
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      </section>

      {/* 7. Quick Checks */}
      <section className="card-garden p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Lightbulb className="w-5 h-5 text-amber-600" />
          <h2 className="font-display font-black text-xl text-slate-900">Kiểm tra nhanh ngay tại bài</h2>
        </div>

        <div className="space-y-5">
          {lesson.quickChecks.map((qc, qIdx) => {
            const selected = quickAnswers[qc.id];
            const checked = Boolean(quickChecked[qc.id]);
            const isCorrect = selected === qc.correctIndex;

            return (
              <div key={qc.id} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <p className="font-bold text-slate-900">
                  Câu {qIdx + 1}: {qc.question}
                </p>
                <div className="grid grid-cols-1 gap-2">
                  {qc.options.map((opt, oIdx) => {
                    const chosen = selected === oIdx;
                    const showCorrect = checked && oIdx === qc.correctIndex;
                    const showWrong = checked && chosen && !isCorrect;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setQuickAnswers((prev) => ({ ...prev, [qc.id]: oIdx }));
                          setQuickChecked((prev) => ({ ...prev, [qc.id]: true }));
                        }}
                        className={`text-left px-4 py-2.5 rounded-xl border-2 text-sm sm:text-base font-semibold flex items-center justify-between cursor-pointer ${
                          showCorrect
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                            : showWrong
                              ? 'bg-rose-50 border-rose-400 text-rose-950'
                              : chosen
                                ? 'bg-sky-50 border-sky-500'
                                : 'bg-white border-slate-200 hover:border-sky-300'
                        }`}
                      >
                        <span>{opt}</span>
                        {showCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                        {showWrong && <XCircle className="w-4 h-4 text-rose-600 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
                {checked && (
                  <div
                    className={`p-3 rounded-xl text-sm ${
                      isCorrect ? 'bg-emerald-100/80 text-emerald-950' : 'bg-amber-100/80 text-amber-950'
                    }`}
                  >
                    <strong>{isCorrect ? 'Chính xác! ' : 'Gợi ý giải thích: '}</strong>
                    {qc.explanation}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Complete lesson action */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isCompleted}
            onClick={handleMarkComplete}
            className={`btn-tactile inline-flex items-center gap-2 px-5 py-3 rounded-2xl font-bold border ${
              isCompleted
                ? 'bg-emerald-100 border-emerald-400 text-emerald-900 cursor-default'
                : 'bg-sky-600 hover:bg-sky-700 border-sky-800 text-white cursor-pointer'
            }`}
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>
              {isCompleted ? 'Đã hoàn thành bài học ✓' : 'Đánh dấu đã hiểu bài học (+20 XP)'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                if (!isCompleted) markLessonCompleted(lesson.id);
                navigate(`/topic-quiz/${lesson.id}`);
              }}
              className="btn-tactile inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm sm:text-base border border-emerald-800 cursor-pointer"
            >
              <span>Kiểm tra ngắn cuối chủ đề</span>
            </button>

            {/* 8. Primary CTA: Luyện tập ngay */}
            <button
              type="button"
              onClick={() => {
                if (!isCompleted) markLessonCompleted(lesson.id);
                navigate(`/practice/${lesson.id}`);
              }}
              className="btn-tactile inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-display font-black text-base sm:text-lg border border-orange-800 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Luyện tập ngay ({practiceCount} câu)</span>
            </button>
          </div>
        </div>

        {justCompletedBanner && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 text-sm font-bold flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <span>Tuyệt vời! Sóc Bông đã lưu hoàn thành bài học này và cộng điểm kinh nghiệm cho con.</span>
          </div>
        )}
      </section>

      {/* 9. Prev / Next Lesson Navigation */}
      <nav className="flex flex-wrap items-center justify-between gap-3 pt-2" aria-label="Chuyển bài học">
        {prevLesson ? (
          <button
            type="button"
            onClick={() => navigate(`/lesson/${prevLesson.id}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border-2 border-slate-200 hover:border-sky-300 font-bold text-sm text-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="truncate max-w-[220px]">Bài trước: {prevLesson.title}</span>
          </button>
        ) : (
          <span />
        )}

        {nextLesson && (
          <button
            type="button"
            onClick={() => navigate(`/lesson/${nextLesson.id}`)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border-2 border-slate-200 hover:border-sky-300 font-bold text-sm text-slate-800 cursor-pointer"
          >
            <span className="truncate max-w-[220px]">Bài tiếp theo: {nextLesson.title}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </nav>
    </div>
  );
}
