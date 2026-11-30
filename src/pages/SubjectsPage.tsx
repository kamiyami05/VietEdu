import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Filter,
  Map,
  Play,
  Search,
} from 'lucide-react';
import { getLessonsBySubject, getQuestionsByLesson } from '../data';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import { DifficultyLevel, Semester, SubjectId } from '../types/curriculum';
import { SubjectIcon } from '../components/BrandLogo';
import { DIFFICULTY_META } from '../components/QuestionRenderer';
import { EmptyState } from '../components/EmptyState';

export function SubjectsPage({ initialSubjectId }: { initialSubjectId?: string }) {
  const { progress, navigate } = useLearning();

  const validSubjectId: SubjectId =
    initialSubjectId && SUBJECT_MAP[initialSubjectId as SubjectId]
      ? (initialSubjectId as SubjectId)
      : 'toan';

  const [selectedSubjectId, setSelectedSubjectId] = useState<SubjectId>(validSubjectId);
  const [semesterFilter, setSemesterFilter] = useState<Semester | 'all'>('all');
  const [skillFilter, setSkillFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<DifficultyLevel | 'all'>('all');
  const [query, setQuery] = useState('');

  // Keep synced when URL changes externally
  useEffect(() => {
    if (initialSubjectId && SUBJECT_MAP[initialSubjectId as SubjectId]) {
      setSelectedSubjectId(initialSubjectId as SubjectId);
      setSkillFilter('all');
      setSemesterFilter('all');
      setDifficultyFilter('all');
    }
  }, [initialSubjectId]);

  const subject = SUBJECT_MAP[selectedSubjectId];
  const allLessons = useMemo(() => getLessonsBySubject(selectedSubjectId), [selectedSubjectId]);

  const availableSkills = useMemo(() => {
    return Array.from(new Set(allLessons.map((l) => l.skill)));
  }, [allLessons]);

  const filteredLessons = useMemo(() => {
    return allLessons.filter((lesson) => {
      if (semesterFilter !== 'all' && lesson.semester !== 'ca-nam' && lesson.semester !== semesterFilter) {
        return false;
      }
      if (skillFilter !== 'all' && lesson.skill !== skillFilter) {
        return false;
      }
      if (difficultyFilter !== 'all') {
        const qs = getQuestionsByLesson(lesson.id);
        if (!qs.some((q) => q.difficulty === difficultyFilter)) return false;
      }
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const matchTitle = lesson.title.toLowerCase().includes(q);
        const matchSkill = lesson.skill.toLowerCase().includes(q);
        const matchObjective = lesson.objectives.some((o) => o.toLowerCase().includes(q));
        if (!matchTitle && !matchSkill && !matchObjective) return false;
      }
      return true;
    });
  }, [allLessons, semesterFilter, skillFilter, difficultyFilter, query]);

  // Determine recent or next uncompleted lesson in this subject
  const continueLesson = useMemo(() => {
    for (const attempt of progress.attempts) {
      if (attempt.subjectId === selectedSubjectId && attempt.lessonId) {
        const found = allLessons.find((l) => l.id === attempt.lessonId);
        if (found) return found;
      }
    }
    return allLessons.find((l) => !progress.completedLessonIds.includes(l.id)) ?? allLessons[0];
  }, [progress.attempts, progress.completedLessonIds, selectedSubjectId, allLessons]);

  const getLessonStatus = (lessonId: string): 'completed' | 'in-progress' | 'not-started' => {
    if (progress.completedLessonIds.includes(lessonId)) return 'completed';
    const hasAttempt = progress.attempts.some((a) => a.lessonId === lessonId);
    if (hasAttempt || progress.viewedLessonIds.includes(lessonId)) return 'in-progress';
    return 'not-started';
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Title & Subject Switcher */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900">
              Danh mục môn học Lớp 3
            </h1>
            <p className="text-sm sm:text-base text-slate-600">
              Theo Chương trình GDPT 2018 &amp; bộ sách Kết nối tri thức với cuộc sống.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/curriculum')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border-2 border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 font-bold text-sm cursor-pointer"
          >
            <Map className="w-4 h-4" />
            <span>Xem Bản đồ chương trình</span>
          </button>
        </div>

        {/* Subject Pills */}
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chọn môn học">
          {SUBJECTS.map((sub) => {
            const active = sub.id === selectedSubjectId;
            return (
              <button
                key={sub.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setSelectedSubjectId(sub.id);
                  setSkillFilter('all');
                  setSemesterFilter('all');
                  setDifficultyFilter('all');
                  navigate(`/subjects/${sub.id}`);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border-2 text-sm font-bold transition-all cursor-pointer ${
                  active
                    ? 'text-white shadow-sm border-slate-900'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-sky-300 hover:bg-sky-50'
                }`}
                style={active ? { backgroundColor: sub.accentColor } : undefined}
              >
                <SubjectIcon iconName={sub.iconName} className="w-4 h-4 shrink-0" />
                <span>{sub.shortName}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Selected Subject Header Card */}
      <div className={`card-garden p-5 sm:p-6 ${subject.bgSoft} ${subject.borderSoft}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className={`text-xs font-extrabold px-2.5 py-0.5 rounded-full ${subject.badgeBg}`}>
                {subject.groupLabel}
              </span>
              <span className="text-xs font-semibold text-slate-600">{subject.textbookReference}</span>
            </div>
            <h2 className="font-display font-black text-2xl text-slate-900">{subject.name}</h2>
            <p className="text-slate-700 text-sm sm:text-base max-w-2xl">{subject.description}</p>
          </div>

          {continueLesson && (
            <button
              type="button"
              onClick={() => navigate(`/lesson/${continueLesson.id}`)}
              className="btn-tactile shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-orange-500 hover:bg-orange-600 text-white font-display font-extrabold border border-orange-800 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Tiếp tục bài gần nhất</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="card-garden p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-700">
          <Filter className="w-4 h-4 text-sky-600" />
          <span>Tìm kiếm &amp; Lọc chủ đề bài học</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search */}
          <div className="relative">
            <label htmlFor="subject-search" className="sr-only">
              Tìm tên bài học
            </label>
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              id="subject-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên bài học..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 text-sm"
            />
          </div>

          {/* Semester */}
          <div>
            <label htmlFor="filter-semester" className="sr-only">
              Chọn học kì
            </label>
            <select
              id="filter-semester"
              value={semesterFilter}
              onChange={(e) => setSemesterFilter(e.target.value as Semester | 'all')}
              className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800"
            >
              <option value="all">Tất cả học kì</option>
              <option value="hk1">Học kì 1</option>
              <option value="hk2">Học kì 2</option>
            </select>
          </div>

          {/* Skill */}
          <div>
            <label htmlFor="filter-skill" className="sr-only">
              Chọn kỹ năng
            </label>
            <select
              id="filter-skill"
              value={skillFilter}
              onChange={(e) => setSkillFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800"
            >
              <option value="all">Tất cả kỹ năng / mạch kiến thức</option>
              {availableSkills.map((sk) => (
                <option key={sk} value={sk}>
                  {sk}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty */}
          <div>
            <label htmlFor="filter-difficulty" className="sr-only">
              Lọc theo mức độ câu hỏi
            </label>
            <select
              id="filter-difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value as DifficultyLevel | 'all')}
              className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-slate-50 text-sm font-semibold text-slate-800"
            >
              <option value="all">Tất cả mức độ khó</option>
              <option value="nhan-biet">{DIFFICULTY_META['nhan-biet'].label}</option>
              <option value="thong-hieu">{DIFFICULTY_META['thong-hieu'].label}</option>
              <option value="van-dung">{DIFFICULTY_META['van-dung'].label}</option>
              <option value="thu-thach">{DIFFICULTY_META['thu-thach'].label}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Lessons List */}
      {filteredLessons.length === 0 ? (
        <EmptyState
          title="Không có bài học khớp bộ lọc"
          description="Thử xóa từ khóa tìm kiếm hoặc chọn lại Tất cả học kì để xem đủ các chủ đề của môn học này."
          actionLabel="Xóa bộ lọc"
          onAction={() => {
            setQuery('');
            setSemesterFilter('all');
            setSkillFilter('all');
            setDifficultyFilter('all');
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredLessons.map((lesson) => {
            const status = getLessonStatus(lesson.id);
            const questions = getQuestionsByLesson(lesson.id);
            const filteredQCount =
              difficultyFilter === 'all'
                ? questions.length
                : questions.filter((q) => q.difficulty === difficultyFilter).length;

            return (
              <div
                key={lesson.id}
                className="card-garden p-5 flex flex-col justify-between gap-4 hover:border-sky-300 transition-colors"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        Chủ đề {lesson.order}
                      </span>
                      <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-800">
                        {lesson.semester === 'hk1'
                          ? 'Học kì 1'
                          : lesson.semester === 'hk2'
                            ? 'Học kì 2'
                            : 'Cả năm'}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">{lesson.skill}</span>
                    </div>

                    {/* Status Badge (Icon + Text, accessible) */}
                    {status === 'completed' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Đã hoàn thành</span>
                      </span>
                    ) : status === 'in-progress' ? (
                      <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-800 bg-amber-100 px-2.5 py-1 rounded-full">
                        <Clock className="w-3.5 h-3.5" />
                        <span>Đang học</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>Chưa học</span>
                      </span>
                    )}
                  </div>

                  <h3 className="font-display font-black text-lg sm:text-xl text-slate-900">
                    {lesson.title}
                  </h3>
                  <p className="text-sm text-slate-600">{lesson.objectives[0]}</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-500">
                    ⏱ ~{lesson.estimatedMinutes} phút • {filteredQCount} câu luyện tập
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/lesson/${lesson.id}`)}
                      className="px-3 py-2 rounded-xl border-2 border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      Bài học
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/topic-quiz/${lesson.id}`)}
                      className="px-3 py-2 rounded-xl border-2 border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-xs sm:text-sm cursor-pointer"
                    >
                      Kiểm tra
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          difficultyFilter === 'all'
                            ? `/practice/${lesson.id}`
                            : `/practice/${lesson.id}?level=${difficultyFilter}`
                        )
                      }
                      className="btn-tactile inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm border border-emerald-800 cursor-pointer"
                    >
                      <span>Luyện tập</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
