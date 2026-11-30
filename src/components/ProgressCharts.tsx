import { DailyStudyPoint, SubjectStats } from '../engine/recommendations';
import { Attempt } from '../types/curriculum';

export function WeeklyStudyChart({ data }: { data: DailyStudyPoint[] }) {
  const maxMinutes = Math.max(10, ...data.map((d) => d.minutes));
  const totalMinutes = Math.round(data.reduce((sum, d) => sum + d.minutes, 0) * 10) / 10;

  if (totalMinutes === 0) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-center">
        <p className="font-bold text-slate-700 mb-1">Chưa ghi nhận thời gian học trong 7 ngày qua</p>
        <p className="text-sm text-slate-500">
          Khi bé mở bài học hoặc làm luyện tập, thời gian thực tế sẽ tự động hiển thị tại đây.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs sm:text-sm text-slate-600">
        <span>Đơn vị: phút học thực tế mỗi ngày</span>
        <span className="font-bold text-sky-700">Tổng tuần: {totalMinutes} phút</span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 560 190"
          className="w-full min-w-[420px] h-48"
          role="img"
          aria-label="Biểu đồ thời gian học thực tế 7 ngày gần nhất"
        >
          {/* Baseline */}
          <line x1="30" y1="148" x2="540" y2="148" stroke="#CBD5E1" strokeWidth="2" />
          {data.map((point, idx) => {
            const colWidth = 68;
            const x = 42 + idx * colWidth;
            const barH = point.minutes > 0 ? Math.max(8, (point.minutes / maxMinutes) * 110) : 2;
            const y = 148 - barH;
            return (
              <g key={point.dateKey}>
                <rect
                  x={x}
                  y={y}
                  width="36"
                  height={barH}
                  rx="6"
                  fill={point.minutes > 0 ? '#2563EB' : '#E2E8F0'}
                />
                <text
                  x={x + 18}
                  y={y - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0F172A"
                >
                  {point.minutes > 0 ? `${point.minutes}p` : '0'}
                </text>
                <text
                  x={x + 18}
                  y="168"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="600"
                  fill="#475569"
                >
                  {point.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function AttemptTrendChart({ attempts }: { attempts: Attempt[] }) {
  const recent = [...attempts].slice(0, 8).reverse();
  if (recent.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-center">
        <p className="font-bold text-slate-700 mb-1">Chưa có dữ liệu biểu đồ tiến bộ</p>
        <p className="text-sm text-slate-500">
          Hoàn thành ít nhất 1 bài luyện tập hoặc kiểm tra để xem tỷ lệ làm đúng theo thời gian.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-xs sm:text-sm text-slate-600">
        Tỷ lệ trả lời đúng (%) qua {recent.length} lần làm bài gần nhất (từ trái sang phải):
      </p>
      <div className="w-full overflow-x-auto">
        <svg
          viewBox="0 0 560 185"
          className="w-full min-w-[420px] h-44"
          role="img"
          aria-label="Biểu đồ tiến bộ tỷ lệ làm đúng theo các lần làm bài"
        >
          <line x1="36" y1="20" x2="540" y2="20" stroke="#E2E8F0" strokeDasharray="4 4" />
          <line x1="36" y1="84" x2="540" y2="84" stroke="#E2E8F0" strokeDasharray="4 4" />
          <line x1="36" y1="148" x2="540" y2="148" stroke="#CBD5E1" strokeWidth="2" />
          <text x="6" y="24" fontSize="10" fill="#64748B">100%</text>
          <text x="12" y="88" fontSize="10" fill="#64748B">50%</text>
          <text x="18" y="152" fontSize="10" fill="#64748B">0%</text>

          {recent.length > 1 && (
            <polyline
              fill="none"
              stroke="#16A34A"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={recent
                .map((att, idx) => {
                  const x = 68 + idx * (450 / Math.max(1, recent.length - 1));
                  const y = 148 - (att.percentage / 100) * 128;
                  return `${x},${y}`;
                })
                .join(' ')}
            />
          )}

          {recent.map((att, idx) => {
            const x =
              recent.length === 1
                ? 280
                : 68 + idx * (450 / Math.max(1, recent.length - 1));
            const y = 148 - (att.percentage / 100) * 128;
            return (
              <g key={att.id}>
                <circle cx={x} cy={y} r="6" fill="#EA580C" stroke="#FFFFFF" strokeWidth="2" />
                <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="800" fill="#0F172A">
                  {att.percentage}%
                </text>
                <text x={x} y="168" textAnchor="middle" fontSize="10" fontWeight="600" fill="#475569">
                  Lần {idx + 1}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export function SubjectAccuracyBars({ stats }: { stats: SubjectStats[] }) {
  const activeStats = stats.filter((s) => s.answeredQuestions > 0);
  if (activeStats.length === 0) {
    return (
      <div className="p-6 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 text-center">
        <p className="font-bold text-slate-700 mb-1">Chưa có kết quả theo từng môn</p>
        <p className="text-sm text-slate-500">
          Hệ thống chỉ tính điểm trung bình sau khi bé thực sự làm bài, không dùng số liệu giả.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {stats.map((s) => (
        <div key={s.subjectId} className="space-y-1">
          <div className="flex items-center justify-between text-sm">
            <span className="font-bold text-slate-800">{s.subjectName}</span>
            <span className="text-slate-600 font-semibold">
              {s.averagePercentage !== null
                ? `${s.averagePercentage}% (${s.correctQuestions}/${s.answeredQuestions} câu) • ${s.completedLessons}/${s.totalLessons} bài học`
                : `Chưa làm bài • ${s.completedLessons}/${s.totalLessons} bài học`}
            </span>
          </div>
          <div className="h-3 rounded-full bg-slate-100 overflow-hidden border border-slate-200">
            <div
              className={`h-full rounded-full transition-all ${
                s.averagePercentage === null
                  ? 'bg-slate-200'
                  : s.averagePercentage >= 80
                    ? 'bg-emerald-500'
                    : s.averagePercentage >= 60
                      ? 'bg-sky-500'
                      : 'bg-orange-500'
              }`}
              style={{ width: `${s.averagePercentage ?? 0}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
