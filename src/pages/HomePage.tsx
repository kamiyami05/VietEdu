import { useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  ClipboardList,
  Flame,
  Play,
  RefreshCw,
  Sparkles,
  Zap,
} from 'lucide-react';
import { ALL_LESSONS } from '../data';
import { ACHIEVEMENT_BADGES, getGardenStage } from '../data/achievements';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import {
  getDailyQuestsStatus,
  getFrequentWrongQuestions,
  getNextRecommendedLessons,
  getRecentLesson,
  getSubjectMasteryStats,
  getWeakTopics,
} from '../engine/recommendations';
import { SubjectIcon } from '../components/BrandLogo';
import { Mascot } from '../components/Mascot';

export function HomePage() {
  const { progress, navigate, updateNickname } = useLearning();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(progress.studentNickname);

  const stage = getGardenStage(progress.xp);
  const recentLesson = getRecentLesson(progress);
  const nextRecommended = getNextRecommendedLessons(progress, 1)[0] ?? ALL_LESSONS[0];
  const dailyQuests = getDailyQuestsStatus(progress);
  const subjectStats = getSubjectMasteryStats(progress);
  const weakTopics = getWeakTopics(progress);
  const wrongQuestions = getFrequentWrongQuestions(progress);
  const pendingParentTasks = progress.parentAssignments.filter((t) => !t.completed);

  const statsMap = Object.fromEntries(subjectStats.map((s) => [s.subjectId, s]));
  const coreSubjects = SUBJECTS.filter((s) => s.group === 'core');
  const otherSubjects = SUBJECTS.filter((s) => s.group !== 'core');

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    updateNickname(nameInput);
    setEditingName(false);
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-sky-600 via-sky-500 to-emerald-500 text-white p-5 sm:p-8 shadow-md border-b-4 border-sky-800">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-4 max-w-2xl">
            <div className="inline-flex flex-wrap items-center gap-2 bg-white/15 backdrop-blur-xs px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold">
              <span>{stage.current.emoji}</span>
              <span>{stage.current.name}</span>
              <span>•</span>
              <span>100% Miễn phí • Không giới hạn lượt làm</span>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display font-black text-2xl sm:text-4xl leading-tight">
                  Chào {progress.studentNickname}! Hôm nay mình học gì nào?
                </h1>
                {!editingName ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(progress.studentNickname);
                      setEditingName(true);
                    }}
                    className="text-xs font-bold bg-white/20 hover:bg-white/30 px-2.5 py-1 rounded-lg cursor-pointer"
                  >
                    Đổi tên gọi
                  </button>
                ) : (
                  <form onSubmit={handleSaveName} className="inline-flex items-center gap-1.5">
                    <label htmlFor="nickname-input" className="sr-only">
                      Tên gọi hiển thị của bé
                    </label>
                    <input
                      id="nickname-input"
                      type="text"
                      maxLength={24}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      className="px-2.5 py-1 rounded-lg text-slate-900 bg-white text-sm font-bold w-40"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold cursor-pointer"
                    >
                      Lưu
                    </button>
                  </form>
                )}
              </div>
              <p className="text-sky-50 text-base sm:text-lg leading-relaxed">
                Tự ôn tập kiến thức Lớp 3 theo Chương trình GDPT 2018 &amp; bộ sách{' '}
                <strong>Kết nối tri thức với cuộc sống</strong> — có bài giảng dễ hiểu, ví dụ từng bước và
                chữa bài chi tiết.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate(`/lesson/${recentLesson ? recentLesson.id : nextRecommended.id}`)}
                className="btn-tactile inline-flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-display font-black text-base sm:text-lg border border-orange-800 shadow-sm cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Bắt đầu học</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(wrongQuestions.length > 0 ? '/review-mistakes' : '/quick-practice')
                }
                className="btn-tactile inline-flex items-center gap-2 px-5 py-3.5 rounded-2xl bg-white hover:bg-sky-50 text-sky-800 font-display font-extrabold text-base border border-sky-200 cursor-pointer"
              >
                <RefreshCw className="w-5 h-5 text-emerald-600" />
                <span>
                  {wrongQuestions.length > 0
                    ? `Ôn tập hôm nay (${wrongQuestions.length} câu nhầm)`
                    : 'Ôn tập hôm nay'}
                </span>
              </button>
            </div>
          </div>

          {/* Mascot & Streak card */}
          <div className="bg-white text-slate-900 rounded-3xl p-4 sm:p-5 border-2 border-emerald-200 shadow-md lg:w-80 shrink-0 space-y-4">
            <Mascot
              mood={progress.attempts.length > 0 ? 'cheering' : 'happy'}
              size={72}
              message={
                progress.attempts.length > 0
                  ? `Con đã làm ${progress.attempts.length} lượt bài tập. Cố gắng giữ nhịp nhé!`
                  : 'Mình là Sóc Bông! Chọn một môn hoặc bấm "Bắt đầu học" cùng mình nha.'
              }
            />
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-2xl bg-orange-50 border border-orange-200 p-3 text-center">
                <div className="flex items-center justify-center gap-1 text-orange-600 font-display font-black text-xl">
                  <Flame className="w-5 h-5 fill-orange-500" />
                  <span>{progress.streakDays} ngày</span>
                </div>
                <p className="text-xs font-bold text-slate-600">Chuỗi học tập</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 text-center">
                <div className="font-display font-black text-xl text-emerald-700">
                  {progress.completedLessonIds.length}/{ALL_LESSONS.length}
                </div>
                <p className="text-xs font-bold text-slate-600">Bài đã học</p>
              </div>
            </div>
            {/* Stage progress bar */}
            <div className="space-y-1">
              <div className="flex justify-between text-xs font-bold text-slate-600">
                <span>{stage.current.emoji} {stage.current.name}</span>
                <span>{stage.next ? `${progress.xp}/${stage.next.minXp} XP` : `${progress.xp} XP`}</span>
              </div>
              <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${stage.progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Parent assigned tasks if any */}
      {pendingParentTasks.length > 0 && (
        <section className="card-garden p-5 bg-amber-50/70 border-amber-300 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-black text-lg text-amber-950 flex items-center gap-2">
              <ClipboardList className="w-5 h-5 text-orange-600" />
              <span>Nhiệm vụ phụ huynh giao cho con ({pendingParentTasks.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/parent')}
              className="text-xs font-bold text-amber-800 hover:underline cursor-pointer"
            >
              Quản lí ở Góc phụ huynh
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {pendingParentTasks.slice(0, 4).map((task) => (
              <div
                key={task.id}
                className="bg-white rounded-2xl p-3.5 border border-amber-200 flex items-center justify-between gap-3"
              >
                <div>
                  <span className="text-xs font-extrabold text-orange-700">
                    {SUBJECT_MAP[task.subjectId]?.shortName}
                  </span>
                  <p className="font-bold text-slate-900 text-sm">{task.lessonTitle}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{task.note}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${task.lessonId}`)}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold cursor-pointer"
                >
                  Học ngay
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Next Step: Recent Lesson + Daily Quests */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Recent / Recommended Next Lesson */}
        <div className="lg:col-span-5 card-garden p-5 sm:p-6 flex flex-col justify-between gap-4 bg-gradient-to-b from-white to-sky-50/50">
          <div className="space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold px-3 py-1 rounded-full bg-sky-100 text-sky-900">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{recentLesson ? 'Bài học gần nhất của con' : 'Gợi ý bước đầu tiên'}</span>
            </span>
            {(() => {
              const target = recentLesson ?? nextRecommended;
              const subj = SUBJECT_MAP[target.subjectId];
              return (
                <>
                  <div className="text-xs font-bold text-slate-500">
                    {subj.name} • {target.skill}
                  </div>
                  <h2 className="font-display font-black text-xl text-slate-900 leading-snug">
                    {target.title}
                  </h2>
                  <p className="text-sm text-slate-600 line-clamp-2">{target.objectives[0]}</p>
                </>
              );
            })()}
          </div>

          <div className="flex flex-wrap gap-2.5 pt-2">
            {(() => {
              const target = recentLesson ?? nextRecommended;
              return (
                <>
                  <button
                    type="button"
                    onClick={() => navigate(`/lesson/${target.id}`)}
                    className="btn-tactile flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold border border-sky-800 cursor-pointer"
                  >
                    <span>Vào bài giảng</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/practice/${target.id}`)}
                    className="btn-tactile inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold border border-emerald-800 cursor-pointer"
                  >
                    <span>Luyện tập</span>
                  </button>
                </>
              );
            })()}
          </div>
        </div>

        {/* Daily Learning Quests */}
        <div className="lg:col-span-7 card-garden p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-black text-xl text-slate-900">
              Nhiệm vụ học tập trong ngày
            </h2>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
              {dailyQuests.filter((q) => q.completed).length}/{dailyQuests.length} hoàn thành
            </span>
          </div>
          <div className="space-y-2.5">
            {dailyQuests.map((quest) => (
              <div
                key={quest.id}
                className={`p-3.5 rounded-2xl border-2 flex items-center justify-between gap-3 ${
                  quest.completed
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <CheckCircle2
                    className={`w-6 h-6 shrink-0 mt-0.5 ${
                      quest.completed ? 'text-emerald-600 fill-emerald-100' : 'text-slate-300'
                    }`}
                  />
                  <div>
                    <p className="font-bold text-slate-900 text-sm sm:text-base">{quest.title}</p>
                    <p className="text-xs sm:text-sm text-slate-600">{quest.description}</p>
                  </div>
                </div>
                {!quest.completed ? (
                  <button
                    type="button"
                    onClick={() => navigate(quest.targetPath)}
                    className="shrink-0 px-3.5 py-2 rounded-xl bg-white hover:bg-sky-50 border-2 border-sky-200 text-sky-700 font-bold text-xs sm:text-sm cursor-pointer"
                  >
                    Làm ngay
                  </button>
                ) : (
                  <span className="shrink-0 text-xs font-extrabold text-emerald-700">
                    +{quest.xpReward} XP
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Subjects Cards */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display font-black text-2xl text-slate-900">
              Các môn học trọng tâm Lớp 3
            </h2>
            <p className="text-sm text-slate-600">
              Chọn môn học để xem danh sách chủ đề, bài giảng lý thuyết và bài tập 4 mức độ.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/subjects')}
            className="text-sm font-bold text-sky-700 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Xem toàn bộ 9 nhóm môn</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coreSubjects.map((subject) => {
            const st = statsMap[subject.id];
            const pct =
              st && st.totalLessons > 0
                ? Math.round((st.completedLessons / st.totalLessons) * 100)
                : 0;
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => navigate(`/subjects/${subject.id}`)}
                className={`card-garden text-left p-5 hover:border-sky-400 transition-all group cursor-pointer flex flex-col justify-between gap-4 ${subject.bgSoft}`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span
                      className="w-12 h-12 rounded-2xl text-white flex items-center justify-center shadow-xs"
                      style={{ backgroundColor: subject.accentColor }}
                    >
                      <SubjectIcon iconName={subject.iconName} className="w-6 h-6" />
                    </span>
                    <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full ${subject.badgeBg}`}>
                      {st?.totalLessons ?? 0} chủ đề
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display font-black text-xl text-slate-900 group-hover:text-sky-700">
                      {subject.name}
                    </h3>
                    <p className="text-sm text-slate-700 mt-1 line-clamp-2">{subject.description}</p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Tiến độ hoàn thành</span>
                    <span>
                      {st?.completedLessons ?? 0}/{st?.totalLessons ?? 0} bài ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-white/90 rounded-full overflow-hidden border border-slate-200">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: subject.accentColor }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Supporting & Supplementary compact strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {otherSubjects.map((subject) => {
            const st = statsMap[subject.id];
            return (
              <button
                key={subject.id}
                type="button"
                onClick={() => navigate(`/subjects/${subject.id}`)}
                className="card-garden p-4 text-left hover:border-emerald-400 flex items-center gap-3.5 cursor-pointer"
              >
                <span
                  className="w-10 h-10 rounded-xl text-white flex items-center justify-center shrink-0"
                  style={{ backgroundColor: subject.accentColor }}
                >
                  <SubjectIcon iconName={subject.iconName} className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold text-slate-500 block">{subject.groupLabel}</span>
                  <h3 className="font-display font-extrabold text-base text-slate-900 truncate">
                    {subject.name}
                  </h3>
                  <span className="text-xs font-semibold text-emerald-700">
                    {st?.completedLessons ?? 0}/{st?.totalLessons ?? 0} bài hoàn thành
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Practice Area + Weak Topics + Badges */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Practice */}
        <div className="lg:col-span-5 card-garden p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-orange-600" />
            <h2 className="font-display font-black text-xl text-slate-900">Luyện tập nhanh (5 câu)</h2>
          </div>
          <p className="text-sm text-slate-600">
            Làm nhanh 5 câu hỏi vừa sức mỗi ngày để giữ thói quen học đều mà không bị quá tải.
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              { label: 'Toán nhanh', path: '/quick-practice?subject=toan', style: 'bg-sky-50 border-sky-200 text-sky-900 hover:bg-sky-100' },
              { label: 'Tiếng Việt nhanh', path: '/quick-practice?subject=tieng-viet', style: 'bg-orange-50 border-orange-200 text-orange-900 hover:bg-orange-100' },
              { label: 'Tiếng Anh nhanh', path: '/quick-practice?subject=tieng-anh', style: 'bg-violet-50 border-violet-200 text-violet-900 hover:bg-violet-100' },
              { label: 'Tổng hợp 3 môn', path: '/quick-practice', style: 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.path)}
                className={`p-3 rounded-2xl border-2 font-bold text-sm text-left transition-colors cursor-pointer ${item.style}`}
              >
                {item.label} →
              </button>
            ))}
          </div>
        </div>

        {/* Weak topics & Badges */}
        <div className="lg:col-span-7 space-y-5">
          {/* Weak topics suggestion */}
          <div className="card-garden p-5 sm:p-6 space-y-3">
            <h2 className="font-display font-black text-xl text-slate-900">
              Con nên ôn lại – Chủ đề cần củng cố
            </h2>
            {weakTopics.length > 0 ? (
              <div className="space-y-2.5">
                {weakTopics.slice(0, 3).map((topic) => (
                  <div
                    key={topic.unitId}
                    className="p-3 rounded-2xl bg-orange-50/70 border border-orange-200 flex flex-wrap items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-extrabold text-orange-800">
                        {SUBJECT_MAP[topic.subjectId].shortName} • Tỷ lệ đúng {topic.accuracy}%
                      </span>
                      <p className="font-bold text-slate-900 text-sm">{topic.unitTitle}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => navigate(`/lesson/${topic.lessonId}`)}
                        className="px-3 py-1.5 rounded-xl bg-white border border-orange-300 hover:bg-orange-100 text-orange-900 text-xs font-extrabold cursor-pointer"
                      >
                        Xem bài học
                      </button>
                      <button
                        type="button"
                        onClick={() => navigate(`/practice/${topic.lessonId}`)}
                        className="px-3 py-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs font-extrabold cursor-pointer"
                      >
                        Luyện lại
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-2xl p-4">
                Hiện tại chưa có chủ đề nào làm sai nhiều. Khi con luyện tập, hệ thống sẽ tự ghi nhận các
                câu hay nhầm để nhắc ôn lại đúng trọng tâm.
              </p>
            )}
          </div>

          {/* Badges */}
          <div className="card-garden p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-black text-xl text-slate-900 flex items-center gap-2">
                <Award className="w-5 h-5 text-amber-600" />
                <span>Thành tích &amp; Huy hiệu ({progress.earnedBadgeIds.length}/{ACHIEVEMENT_BADGES.length})</span>
              </h2>
              <button
                type="button"
                onClick={() => navigate('/curriculum')}
                className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                Xem hành trình →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ACHIEVEMENT_BADGES.slice(0, 4).map((badge) => {
                const unlocked = progress.earnedBadgeIds.includes(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`p-3 rounded-2xl border text-center space-y-1 ${
                      unlocked
                        ? 'bg-amber-50 border-amber-300'
                        : 'bg-slate-50 border-slate-200 opacity-65'
                    }`}
                  >
                    <div className="text-2xl">{unlocked ? badge.icon : '🔒'}</div>
                    <p className="font-bold text-xs text-slate-900">{badge.title}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
