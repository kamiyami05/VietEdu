import { useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock, Compass, Map, Sparkles } from 'lucide-react';
import { ALL_LESSONS, ALL_QUESTIONS, ALL_UNITS } from '../data';
import { ACHIEVEMENT_BADGES, GARDEN_STAGES, getGardenStage } from '../data/achievements';
import { CURRICULUM_MAP } from '../data/curriculumMap';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import { SubjectId } from '../types/curriculum';

export function CurriculumMapPage() {
  const { progress, navigate } = useLearning();
  const [subjectFilter, setSubjectFilter] = useState<SubjectId | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'implemented' | 'partial' | 'planned'>('all');

  const stage = getGardenStage(progress.xp);

  const filteredEntries = useMemo(() => {
    return CURRICULUM_MAP.filter((entry) => {
      if (subjectFilter !== 'all' && entry.subjectId !== subjectFilter) return false;
      if (statusFilter !== 'all' && entry.status !== statusFilter) return false;
      return true;
    });
  }, [subjectFilter, statusFilter]);

  const implementedCount = CURRICULUM_MAP.filter((e) => e.status === 'implemented').length;
  const partialCount = CURRICULUM_MAP.filter((e) => e.status === 'partial').length;
  const plannedCount = CURRICULUM_MAP.filter((e) => e.status === 'planned').length;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-14">
      {/* Garden Journey Map & Badges */}
      <section className="card-garden p-5 sm:p-7 space-y-5 bg-gradient-to-br from-emerald-50 via-white to-sky-50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 flex items-center gap-2.5">
              <Compass className="w-7 h-7 text-emerald-600" />
              <span>Hành trình Vườn Tri Thức &amp; Bản đồ Chương trình</span>
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Khuyến khích con học đều mỗi ngày, sửa lỗi cẩn thận và không tạo áp lực bảng xếp hạng công khai.
            </p>
          </div>
          <div className="bg-white border-2 border-emerald-200 rounded-2xl px-4 py-2.5 text-center">
            <span className="text-xs font-bold text-slate-500 block">Điểm kinh nghiệm</span>
            <span className="font-display font-black text-xl text-emerald-700">{progress.xp} XP</span>
          </div>
        </div>

        {/* 5 Garden Journey Milestones */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {GARDEN_STAGES.map((st) => {
            const reached = progress.xp >= st.minXp;
            const isCurrent = stage.current.level === st.level;
            return (
              <div
                key={st.level}
                className={`p-3.5 rounded-2xl border-2 space-y-1 ${
                  isCurrent
                    ? 'bg-emerald-600 border-emerald-800 text-white shadow-sm'
                    : reached
                      ? 'bg-white border-emerald-300 text-slate-900'
                      : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-2xl">{st.emoji}</span>
                  <span className="text-xs font-extrabold">{st.minXp} XP</span>
                </div>
                <p className="font-display font-black text-sm">{st.name}</p>
                <p className={`text-xs ${isCurrent ? 'text-emerald-50' : 'text-slate-600'}`}>
                  {st.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* All 8 Badges */}
        <div className="space-y-3 pt-2">
          <h2 className="font-display font-black text-lg text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-600" />
            <span>Bộ sưu tập Huy hiệu ({progress.earnedBadgeIds.length}/{ACHIEVEMENT_BADGES.length})</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {ACHIEVEMENT_BADGES.map((badge) => {
              const earned = progress.earnedBadgeIds.includes(badge.id);
              return (
                <div
                  key={badge.id}
                  className={`p-3.5 rounded-2xl border-2 flex items-start gap-3 ${
                    earned
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-white/80 border-slate-200 opacity-70'
                  }`}
                >
                  <span className="text-2xl shrink-0">{earned ? badge.icon : '🔒'}</span>
                  <div>
                    <p className="font-display font-extrabold text-sm text-slate-900">{badge.title}</p>
                    <p className="text-xs text-slate-600 mt-0.5">{badge.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Curriculum Map Transparency Matrix */}
      <section className="card-garden p-5 sm:p-7 space-y-5">
        <div className="space-y-2">
          <h2 className="font-display font-black text-xl sm:text-2xl text-slate-900 flex items-center gap-2">
            <Map className="w-6 h-6 text-sky-600" />
            <span>Bản đồ chương trình Lớp 3 (GDPT 2018 – Kết nối tri thức 2026–2027)</span>
          </h2>
          <p className="text-sm text-slate-600">
            Theo dõi minh bạch các mạch kiến thức đã triển khai đầy đủ ở phiên bản đầu tiên (
            <strong>{ALL_UNITS.length} chủ đề</strong>, <strong>{ALL_LESSONS.length} bài giảng</strong>,{' '}
            <strong>{ALL_QUESTIONS.length} câu hỏi có lời giải</strong>) và những phần còn cần mở rộng thêm.
          </p>
        </div>

        {/* Coverage counters */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200">
            <span className="text-xs font-extrabold text-emerald-800 block">Đã triển khai trọng tâm</span>
            <span className="font-display font-black text-2xl text-emerald-900">{implementedCount} mạch</span>
          </div>
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200">
            <span className="text-xs font-extrabold text-amber-800 block">Đã có phần nền tảng (cần mở rộng thêm bài nhánh)</span>
            <span className="font-display font-black text-2xl text-amber-900">{partialCount} mạch</span>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <span className="text-xs font-extrabold text-slate-600 block">Tổng số mục theo dõi</span>
            <span className="font-display font-black text-2xl text-slate-900">{CURRICULUM_MAP.length} mạch ({plannedCount} chờ)</span>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-3">
          <select
            aria-label="Lọc bản đồ theo môn học"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as SubjectId | 'all')}
            className="px-3.5 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-bold text-slate-800"
          >
            <option value="all">Tất cả môn học</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo trạng thái triển khai"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
            className="px-3.5 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-bold text-slate-800"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="implemented">Đã triển khai</option>
            <option value="partial">Triển khai một phần</option>
            <option value="planned">Chờ bổ sung</option>
          </select>
        </div>

        {/* Entries list */}
        <div className="space-y-3">
          {filteredEntries.map((entry) => {
            const subj = SUBJECT_MAP[entry.subjectId];
            return (
              <div
                key={entry.id}
                className="p-4 rounded-2xl border-2 border-slate-200 bg-white space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${subj.badgeBg}`}>
                      {subj.shortName}
                    </span>
                    <span className="text-xs font-bold text-slate-500">
                      {entry.semester === 'hk1'
                        ? 'Học kì 1'
                        : entry.semester === 'hk2'
                          ? 'Học kì 2'
                          : 'Cả năm'}
                    </span>
                  </div>

                  {entry.status === 'implemented' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-900">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Đã có bài học &amp; luyện tập</span>
                    </span>
                  ) : entry.status === 'partial' ? (
                    <span className="inline-flex items-center gap-1 text-xs font-extrabold px-2.5 py-1 rounded-full bg-amber-100 text-amber-900">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Đã có trọng tâm • Tiếp tục mở rộng</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                      <Clock className="w-3.5 h-3.5" />
                      <span>Chưa mở bài học</span>
                    </span>
                  )}
                </div>

                <h3 className="font-display font-black text-base sm:text-lg text-slate-900">
                  {entry.chapterTitle}
                </h3>

                <ul className="space-y-1 text-sm text-slate-700">
                  {entry.requiredOutcomes.map((req, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-sky-600 font-bold">•</span>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                  <span className="text-slate-600">{entry.notes}</span>
                  {entry.linkedUnitIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => navigate(`/subjects/${entry.subjectId}`)}
                      className="font-extrabold text-sky-700 hover:underline cursor-pointer"
                    >
                      Mở bài học môn {subj.shortName} →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
