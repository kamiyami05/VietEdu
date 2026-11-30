import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookCheck,
  CheckCircle2,
  ClipboardPlus,
  Clock,
  Download,
  ExternalLink,
  RotateCcw,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { ALL_LESSONS, getLessonsBySubject } from '../data';
import { SUBJECTS, SUBJECT_MAP } from '../data/subjects';
import { useLearning } from '../context/LearningContext';
import {
  getFrequentWrongQuestions,
  getNextRecommendedLessons,
  getPracticedTopicsSummary,
  getSubjectMasteryStats,
  getWeakTopics,
  getWeeklyStudyChartData,
} from '../engine/recommendations';
import { getLocalDateKey } from '../engine/storage';
import { SubjectId } from '../types/curriculum';
import {
  AttemptTrendChart,
  SubjectAccuracyBars,
  WeeklyStudyChart,
} from '../components/ProgressCharts';

function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} giây`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return secs > 0 ? `${mins} phút ${secs} giây` : `${mins} phút`;
}

export function ParentPage() {
  const {
    progress,
    navigate,
    assignParentTask,
    removeParentTask,
    resetAllProgress,
    importProgressJson,
  } = useLearning();

  const [assignSubjectId, setAssignSubjectId] = useState<SubjectId>('toan');
  const subjectLessons = useMemo(() => getLessonsBySubject(assignSubjectId), [assignSubjectId]);
  const [assignLessonId, setAssignLessonId] = useState<string>(() => subjectLessons[0]?.id ?? 'toan-l1');
  const [assignNote, setAssignNote] = useState('');
  const [assignSuccessMsg, setAssignSuccessMsg] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const todayKey = getLocalDateKey();
  const todaySeconds = progress.studySecondsByDate[todayKey] ?? 0;
  const weeklyData = useMemo(() => getWeeklyStudyChartData(progress), [progress]);
  const weeklyTotalMinutes =
    Math.round(weeklyData.reduce((sum, p) => sum + p.minutes, 0) * 10) / 10;

  const subjectStats = useMemo(() => getSubjectMasteryStats(progress), [progress]);
  const weakTopics = useMemo(() => getWeakTopics(progress), [progress]);
  const practicedTopics = useMemo(() => getPracticedTopicsSummary(progress), [progress]);
  const wrongQuestions = useMemo(() => getFrequentWrongQuestions(progress), [progress]);
  const recommendedNext = useMemo(() => getNextRecommendedLessons(progress, 3), [progress]);

  const handleSubjectChange = (nextSub: SubjectId) => {
    setAssignSubjectId(nextSub);
    const list = getLessonsBySubject(nextSub);
    setAssignLessonId(list[0]?.id ?? '');
  };

  const handleAssignSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignLessonId) return;
    assignParentTask(assignSubjectId, assignLessonId, assignNote);
    setAssignNote('');
    setAssignSuccessMsg('Đã giao nhiệm vụ ôn tập cho bé! Nhiệm vụ sẽ hiển thị ngay trên Trang chủ.');
    window.setTimeout(() => setAssignSuccessMsg(null), 4000);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tien-do-vuon-tri-thuc-lop3-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importProgressJson(text);
    setImportStatus(res);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-14">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display font-black text-2xl sm:text-3xl text-slate-900 flex items-center gap-2.5">
            <Users className="w-7 h-7 text-sky-600" />
            <span>Góc phụ huynh – Theo dõi tiến độ thực tế</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Mọi số liệu bên dưới được tổng hợp trực tiếp từ quá trình học tập của{' '}
            <strong>{progress.studentNickname}</strong> lưu trên thiết bị này (không dùng số liệu giả).
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/curriculum')}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border-2 border-emerald-200 text-emerald-900 font-bold text-sm cursor-pointer shrink-0"
        >
          <span>Đối chiếu Bản đồ chương trình</span>
          <ExternalLink className="w-4 h-4" />
        </button>
      </div>

      {/* Real Activity Overview Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="card-garden p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <Clock className="w-4 h-4 text-sky-600" />
            <span>Thời gian học hôm nay</span>
          </div>
          <div className="font-display font-black text-2xl text-slate-900">
            {todaySeconds > 0 && todaySeconds < 60
              ? `${todaySeconds} giây`
              : `${Math.round((todaySeconds / 60) * 10) / 10} phút`}
          </div>
          <p className="text-xs text-slate-500">Tuần này: {weeklyTotalMinutes} phút</p>
        </div>

        <div className="card-garden p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <BookCheck className="w-4 h-4 text-emerald-600" />
            <span>Bài học đã hoàn thành</span>
          </div>
          <div className="font-display font-black text-2xl text-emerald-700">
            {progress.completedLessonIds.length} / {ALL_LESSONS.length}
          </div>
          <p className="text-xs text-slate-500">
            Chủ đề đã luyện: {practicedTopics.length} • Đã mở: {progress.viewedLessonIds.length} bài
          </p>
        </div>

        <div className="card-garden p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <CheckCircle2 className="w-4 h-4 text-orange-600" />
            <span>Lượt luyện tập &amp; kiểm tra</span>
          </div>
          <div className="font-display font-black text-2xl text-slate-900">
            {progress.attempts.length} lượt
          </div>
          <p className="text-xs text-slate-500">Chuỗi ngày học: {progress.streakDays} ngày</p>
        </div>

        <div className="card-garden p-4 sm:p-5 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>Câu cần ôn lại hiện tại</span>
          </div>
          <div className="font-display font-black text-2xl text-amber-700">
            {wrongQuestions.length} câu
          </div>
          <p className="text-xs text-slate-500">
            Đã tự sửa thành công: {progress.masteredSimilarIds.length} dạng
          </p>
        </div>
      </section>

      {/* Real Charts Section */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="card-garden p-5 sm:p-6 space-y-3">
          <h2 className="font-display font-black text-lg text-slate-900">
            Thời gian học theo ngày và tuần (7 ngày gần nhất)
          </h2>
          <WeeklyStudyChart data={weeklyData} />
        </div>

        <div className="card-garden p-5 sm:p-6 space-y-3">
          <h2 className="font-display font-black text-lg text-slate-900">
            Biểu đồ tiến bộ theo thời gian
          </h2>
          <AttemptTrendChart attempts={progress.attempts} />
        </div>
      </section>

      {/* Subject Breakdown & Assign Task */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Per-Subject Results */}
        <div className="lg:col-span-7 card-garden p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-black text-xl text-slate-900">
            Kết quả học tập từng môn
          </h2>
          <SubjectAccuracyBars stats={subjectStats} />
        </div>

        {/* Assign Study Task to Child */}
        <div className="lg:col-span-5 card-garden p-5 sm:p-6 space-y-4 bg-amber-50/40 border-amber-200">
          <h2 className="font-display font-black text-xl text-slate-900 flex items-center gap-2">
            <ClipboardPlus className="w-5 h-5 text-orange-600" />
            <span>Giao nhiệm vụ ôn tập cho con</span>
          </h2>
          <form onSubmit={handleAssignSubmit} className="space-y-3">
            <div>
              <label htmlFor="assign-subject" className="block text-xs font-bold text-slate-700 mb-1">
                Chọn môn học
              </label>
              <select
                id="assign-subject"
                value={assignSubjectId}
                onChange={(e) => handleSubjectChange(e.target.value as SubjectId)}
                className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm font-semibold"
              >
                {SUBJECTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-lesson" className="block text-xs font-bold text-slate-700 mb-1">
                Chọn chủ đề / bài học
              </label>
              <select
                id="assign-lesson"
                value={assignLessonId}
                onChange={(e) => setAssignLessonId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm font-semibold"
              >
                {subjectLessons.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="assign-note" className="block text-xs font-bold text-slate-700 mb-1">
                Lời nhắn cho con (tùy chọn)
              </label>
              <input
                id="assign-note"
                type="text"
                value={assignNote}
                onChange={(e) => setAssignNote(e.target.value)}
                placeholder="Ví dụ: Con ôn lại bảng nhân 7 và làm 5 câu nhé!"
                className="w-full px-3 py-2 rounded-xl border-2 border-slate-200 bg-white text-sm"
              />
            </div>

            <button
              type="submit"
              className="btn-tactile w-full py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm border border-orange-800 cursor-pointer"
            >
              Giao nhiệm vụ ngay
            </button>
          </form>

          {assignSuccessMsg && (
            <p className="text-xs font-bold text-emerald-800 bg-emerald-100 rounded-xl px-3 py-2">
              ✓ {assignSuccessMsg}
            </p>
          )}

          {progress.parentAssignments.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-amber-200">
              <p className="text-xs font-extrabold text-slate-700">Nhiệm vụ đã giao:</p>
              <div className="space-y-1.5 max-h-44 overflow-y-auto">
                {progress.parentAssignments.map((task) => (
                  <div
                    key={task.id}
                    className="bg-white rounded-xl p-2.5 border border-slate-200 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-bold ${
                          task.completed ? 'line-through text-emerald-700' : 'text-slate-900'
                        }`}
                      >
                        {task.lessonTitle}
                      </span>
                      <span className="block text-slate-500 truncate">{task.note}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold ${
                          task.completed
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {task.completed ? 'Xong' : 'Chờ làm'}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeParentTask(task.id)}
                        aria-label={`Xóa nhiệm vụ ${task.lessonTitle}`}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Weak Topics + Frequent Wrong Questions + Recommendations */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Weak Topics */}
        <div className="card-garden p-5 space-y-3">
          <h2 className="font-display font-black text-lg text-slate-900">Con nên ôn lại (Chủ đề cần củng cố)</h2>
          {weakTopics.length > 0 ? (
            <div className="space-y-2.5">
              {weakTopics.map((w) => (
                <div key={w.unitId} className="p-3 rounded-xl bg-rose-50 border border-rose-200 space-y-1.5">
                  <div className="flex justify-between text-xs font-bold text-rose-800">
                    <span>{SUBJECT_MAP[w.subjectId].shortName}</span>
                    <span>Đúng {w.accuracy}%</span>
                  </div>
                  <p className="text-sm font-bold text-slate-900">{w.unitTitle}</p>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/lesson/${w.lessonId}`)}
                      className="text-xs font-extrabold text-sky-700 hover:underline cursor-pointer"
                    >
                      Mở bài giảng →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/practice/${w.lessonId}`)}
                      className="text-xs font-extrabold text-orange-700 hover:underline cursor-pointer"
                    >
                      Luyện tập lại →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
              Chưa có chủ đề yếu nào được ghi nhận (hoặc con đang đạt từ 80% trở lên ở các chủ đề đã làm).
            </p>
          )}
        </div>

        {/* Frequent Wrong Questions */}
        <div className="card-garden p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-black text-lg text-slate-900">Câu thường trả lời sai</h2>
            {wrongQuestions.length > 0 && (
              <button
                type="button"
                onClick={() => navigate('/review-mistakes')}
                className="text-xs font-extrabold text-orange-700 hover:underline cursor-pointer"
              >
                Ôn lại tất cả →
              </button>
            )}
          </div>
          {wrongQuestions.length > 0 ? (
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {wrongQuestions.slice(0, 6).map(({ question, wrongCount }) => (
                <div key={question.id} className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-1">
                  <div className="flex justify-between text-xs font-bold text-amber-900">
                    <span>{SUBJECT_MAP[question.subjectId].shortName} • {question.topicTag}</span>
                    <span>Nhầm {wrongCount} lần</span>
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-2">
                    {question.prompt}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-3.5 border border-slate-200">
              Hiện chưa có câu sai tồn đọng. Các câu làm nhầm sẽ hiển thị ở đây cho đến khi con làm
              đúng lại hoặc vượt qua câu tương tự.
            </p>
          )}
        </div>

        {/* Next Recommended Content */}
        <div className="card-garden p-5 space-y-3">
          <h2 className="font-display font-black text-lg text-slate-900">Đề xuất nội dung nên ôn tiếp</h2>
          <div className="space-y-2.5">
            {recommendedNext.map((lesson) => (
              <div
                key={lesson.id}
                className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <span className="text-xs font-bold text-sky-800">
                    {SUBJECT_MAP[lesson.subjectId].shortName} • {lesson.skill}
                  </span>
                  <p className="text-sm font-bold text-slate-900 truncate">{lesson.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate(`/lesson/${lesson.id}`)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold cursor-pointer"
                >
                  Học
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Attempt History */}
      <section className="card-garden p-5 sm:p-6 space-y-3">
        <h2 className="font-display font-black text-xl text-slate-900">
          Lịch sử làm bài gần đây ({progress.attempts.length} lượt)
        </h2>
        {progress.attempts.length === 0 ? (
          <p className="text-sm text-slate-600 bg-slate-50 rounded-xl p-4 border border-slate-200">
            Chưa có lượt làm bài nào được lưu. Kết quả sẽ tự động lưu lại trên trình duyệt ngay khi con hoàn thành bài tập.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b-2 border-slate-200 text-slate-600 text-xs">
                  <th className="py-2 pr-4">Bài làm</th>
                  <th className="py-2 px-3">Số câu đúng</th>
                  <th className="py-2 px-3">Tỷ lệ</th>
                  <th className="py-2 px-3">Thời gian</th>
                  <th className="py-2 pl-3 text-right">Xem bài chữa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {progress.attempts.slice(0, 12).map((att) => (
                  <tr key={att.id} className="hover:bg-slate-50">
                    <td className="py-2.5 pr-4 font-bold text-slate-900">{att.title}</td>
                    <td className="py-2.5 px-3 font-semibold">
                      {att.correctCount}/{att.totalCount}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-extrabold ${
                          att.percentage >= 80
                            ? 'bg-emerald-100 text-emerald-900'
                            : att.percentage >= 50
                              ? 'bg-sky-100 text-sky-900'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {att.percentage}%
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-slate-600">{formatDuration(att.durationSeconds)}</td>
                    <td className="py-2.5 pl-3 text-right">
                      <button
                        type="button"
                        onClick={() => navigate(`/results/${att.id}`)}
                        className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                      >
                        Chi tiết →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Local Data Privacy, Backup & Reset */}
      <section className="card-garden p-5 sm:p-6 space-y-3 bg-slate-50">
        <h2 className="font-display font-black text-lg text-slate-900">
          Quản lí dữ liệu học tập cục bộ &amp; Quyền riêng tư
        </h2>
        <p className="text-sm text-slate-600">
          Vườn Tri Thức Lớp 3 không yêu cầu tạo tài khoản, không thu thập họ tên đầy đủ, ngày sinh hay
          số điện thoại của trẻ. Mọi tiến độ được lưu an toàn ngay trên trình duyệt thiết bị này.
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border-2 border-slate-200 hover:border-sky-400 text-slate-800 font-bold text-sm cursor-pointer"
          >
            <Download className="w-4 h-4 text-sky-600" />
            <span>Tải bản sao lưu (.json)</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
            id="import-json-input"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border-2 border-slate-200 hover:border-emerald-400 text-slate-800 font-bold text-sm cursor-pointer"
          >
            <Upload className="w-4 h-4 text-emerald-600" />
            <span>Khôi phục từ tệp sao lưu</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border-2 border-rose-200 hover:bg-rose-50 text-rose-700 font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Đặt lại tiến độ về ban đầu</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-300 px-3 py-1.5 rounded-xl">
              <span className="text-xs font-bold text-rose-900">Xác nhận xóa dữ liệu cục bộ?</span>
              <button
                type="button"
                onClick={() => {
                  resetAllProgress();
                  setConfirmReset(false);
                }}
                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
              >
                Đồng ý xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold cursor-pointer"
              >
                Hủy
              </button>
            </div>
          )}
        </div>

        {importStatus && (
          <p
            className={`text-sm font-bold px-3 py-2 rounded-xl ${
              importStatus.ok ? 'bg-emerald-100 text-emerald-900' : 'bg-rose-100 text-rose-900'
            }`}
          >
            {importStatus.message}
          </p>
        )}
      </section>
    </div>
  );
}
