import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  Volume2,
  XCircle,
} from 'lucide-react';
import { DifficultyLevel, Question } from '../types/curriculum';
import { DiagramRenderer } from './VisualDiagrams';

export const DIFFICULTY_META: Record<
  DifficultyLevel,
  { label: string; badgeClass: string; desc: string }
> = {
  'nhan-biet': {
    label: 'Mức 1: Nhận biết',
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    desc: 'Ghi nhớ và nhận diện kiến thức cơ bản',
  },
  'thong-hieu': {
    label: 'Mức 2: Thông hiểu',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-300',
    desc: 'Hiểu bản chất và vận dụng trực tiếp',
  },
  'van-dung': {
    label: 'Mức 3: Vận dụng',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    desc: 'Giải quyết tình huống và bài toán thực tế',
  },
  'thu-thach': {
    label: 'Mức 4: Thử thách',
    badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
    desc: 'Suy luận tổng hợp nâng cao vừa sức lớp 3',
  },
};

export function speakPhrase(text: string, lang: 'en-US' | 'vi-VN' = 'en-US'): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = lang === 'en-US' ? 0.88 : 0.95; // Clear pace for Grade 3 learners
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function speakEnglishPhrase(text: string): boolean {
  return speakPhrase(text, 'en-US');
}

interface QuestionRendererProps {
  question: Question;
  value: string | string[] | Record<string, string> | undefined;
  onChange: (val: string | string[] | Record<string, string>) => void;
  disabled?: boolean;
  feedbackState?: {
    checked: boolean;
    isCorrect: boolean;
  };
}

export function QuestionRenderer({
  question,
  value,
  onChange,
  disabled = false,
  feedbackState,
}: QuestionRendererProps) {
  const [showHint, setShowHint] = useState(false);
  const [showSampleWriting, setShowSampleWriting] = useState(false);
  const [audioNotice, setAudioNotice] = useState<string | null>(null);

  const diffMeta = DIFFICULTY_META[question.difficulty];

  const handlePlayAudio = () => {
    if (!question.audioText) return;
    const lang = question.subjectId === 'tieng-anh' ? 'en-US' : 'vi-VN';
    const ok = speakPhrase(question.audioText, lang);
    if (!ok) {
      setAudioNotice('Trình duyệt hiện tại chưa hỗ trợ đọc giọng nói tự động. Con có thể đọc thầm nội dung ở trên nhé!');
    } else {
      setAudioNotice(null);
    }
  };

  // Matching helper: current map
  const matchingMap: Record<string, string> =
    value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, string>)
      : {};

  // Ordering helper: current ordered list
  const orderedList: string[] =
    Array.isArray(value) && value.length > 0
      ? value
      : question.orderingItems ?? [];

  const moveOrderingItem = (index: number, direction: -1 | 1) => {
    if (disabled) return;
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= orderedList.length) return;
    const copy = [...orderedList];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIndex, 0, moved);
    onChange(copy);
  };

  const rightChoices = question.matchingPairs
    ? [...question.matchingPairs.map((p) => p.right)].sort((a, b) => a.localeCompare(b, 'vi'))
    : [];

  return (
    <div className="space-y-4">
      {/* Tags header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-xs font-extrabold px-2.5 py-1 rounded-full border ${diffMeta.badgeClass}`}>
            {diffMeta.label}
          </span>
          <span className="text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full">
            {question.topicTag}
          </span>
        </div>
        {question.audioText && (
          <button
            type="button"
            onClick={handlePlayAudio}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-100 hover:bg-violet-200 text-violet-900 font-bold text-xs sm:text-sm cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe phát âm</span>
          </button>
        )}
      </div>

      {audioNotice && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
          {audioNotice}
        </p>
      )}

      {/* Optional reading passage */}
      {question.passage && (
        <div className="notebook-paper border-2 border-amber-200 rounded-2xl p-4 sm:p-5 space-y-2">
          {question.passageTitle && (
            <h4 className="font-display font-extrabold text-amber-950 text-base">
              📖 {question.passageTitle}
            </h4>
          )}
          <p className="text-slate-800 whitespace-pre-line leading-relaxed text-[15px] sm:text-base">
            {question.passage}
          </p>
        </div>
      )}

      {/* Prompt */}
      <h3 className="font-display font-extrabold text-lg sm:text-xl text-slate-900 leading-snug whitespace-pre-line">
        {question.prompt}
      </h3>

      {/* Optional visual diagram */}
      {question.diagram && <DiagramRenderer spec={question.diagram} />}

      {/* Hint toggle */}
      {question.hint && (
        <div>
          <button
            type="button"
            onClick={() => setShowHint((v) => !v)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-amber-700 hover:text-amber-900 bg-amber-50 hover:bg-amber-100 px-3 py-1.5 rounded-xl border border-amber-200 cursor-pointer"
          >
            <Lightbulb className="w-4 h-4" />
            <span>{showHint ? 'Ẩn gợi ý' : 'Xem gợi ý nhỏ'}</span>
          </button>
          {showHint && (
            <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
              💡 {question.hint}
            </div>
          )}
        </div>
      )}

      {/* Interactive Inputs by Question Type */}
      {(question.type === 'single-choice' ||
        question.type === 'reading' ||
        question.type === 'image-choice') && (
        <div className="grid grid-cols-1 gap-2.5" role="radiogroup" aria-label="Các lựa chọn trả lời">
          {(question.options ?? []).map((opt, idx) => {
            const letter = ['A', 'B', 'C', 'D'][idx] ?? String(idx + 1);
            const selected = value === opt;
            const isCorrectOpt = feedbackState?.checked && opt === question.correctAnswer;
            const isWrongSelected = feedbackState?.checked && selected && !feedbackState.isCorrect;

            let cardStyle =
              'bg-white border-slate-200 hover:border-sky-400 hover:bg-sky-50/50 text-slate-800';
            if (isCorrectOpt) {
              cardStyle = 'bg-emerald-50 border-emerald-500 text-emerald-950 ring-2 ring-emerald-200';
            } else if (isWrongSelected) {
              cardStyle = 'bg-rose-50 border-rose-400 text-rose-950';
            } else if (selected) {
              cardStyle = 'bg-sky-50 border-sky-600 text-sky-950 ring-2 ring-sky-200';
            }

            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChange(opt)}
                className={`w-full text-left p-3.5 sm:p-4 rounded-2xl border-2 border-b-4 transition-all flex items-center gap-3 min-h-[52px] cursor-pointer disabled:cursor-default ${cardStyle}`}
              >
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center font-display font-black text-sm shrink-0 ${
                    isCorrectOpt
                      ? 'bg-emerald-600 text-white'
                      : isWrongSelected
                        ? 'bg-rose-600 text-white'
                        : selected
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {letter}
                </span>
                <span className="font-semibold text-base flex-1">{opt}</span>
                {isCorrectOpt && <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />}
                {isWrongSelected && <XCircle className="w-5 h-5 text-rose-600 shrink-0" />}
              </button>
            );
          })}
        </div>
      )}

      {question.type === 'true-false' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Chọn Đúng hoặc Sai">
          {['Đúng', 'Sai'].map((opt) => {
            const selected = value === opt;
            const isCorrectOpt = feedbackState?.checked && opt === question.correctAnswer;
            const isWrongSelected = feedbackState?.checked && selected && !feedbackState.isCorrect;

            let style = 'bg-white border-slate-200 hover:border-sky-400 text-slate-800';
            if (isCorrectOpt) {
              style = 'bg-emerald-50 border-emerald-500 text-emerald-950';
            } else if (isWrongSelected) {
              style = 'bg-rose-50 border-rose-400 text-rose-950';
            } else if (selected) {
              style = 'bg-sky-50 border-sky-600 text-sky-950 ring-2 ring-sky-200';
            }

            return (
              <button
                key={opt}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={disabled}
                onClick={() => onChange(opt)}
                className={`p-4 rounded-2xl border-2 border-b-4 font-display font-extrabold text-lg flex items-center justify-center gap-2.5 min-h-[58px] cursor-pointer disabled:cursor-default ${style}`}
              >
                {opt === 'Đúng' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600" />
                )}
                <span>{opt}</span>
              </button>
            );
          })}
        </div>
      )}

      {(question.type === 'fill-blank' || question.type === 'word-problem') && (
        <div className="space-y-2">
          <label htmlFor={`input-${question.id}`} className="block text-sm font-bold text-slate-700">
            {question.type === 'word-problem'
              ? 'Nhập đáp số của bài toán:'
              : 'Nhập câu trả lời của con vào ô bên dưới:'}
          </label>
          <input
            id={`input-${question.id}`}
            type="text"
            disabled={disabled}
            value={typeof value === 'string' ? value : ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Gõ đáp án tại đây..."
            className="w-full sm:max-w-md px-4 py-3 rounded-2xl border-2 border-slate-300 bg-white focus:border-sky-600 text-lg font-bold text-slate-900 disabled:bg-slate-50"
          />
          <p className="text-xs text-slate-500 flex items-center gap-1">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Với câu tiếng Việt hoặc tiếng Anh, hãy chú ý viết đúng chính tả nhé.</span>
          </p>
        </div>
      )}

      {question.type === 'writing' && question.writingGuide && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-sky-50/80 border-2 border-sky-200 space-y-2.5">
            <p className="font-display font-extrabold text-sm sm:text-base text-sky-950">
              📝 Gợi ý lập ý cho đoạn viết:
            </p>
            <ul className="space-y-1 text-sm text-slate-800 list-disc pl-5">
              {question.writingGuide.outlineHints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
            <div className="pt-2 border-t border-sky-200/70 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
              <span>• <strong>Nội dung:</strong> {question.writingGuide.rubric.content}</span>
              <span>• <strong>Trình tự:</strong> {question.writingGuide.rubric.structure}</span>
              <span>• <strong>Diễn đạt:</strong> {question.writingGuide.rubric.expression}</span>
              <span>• <strong>Chính tả:</strong> {question.writingGuide.rubric.spelling}</span>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor={`writing-${question.id}`} className="text-sm font-bold text-slate-800">
                Viết câu trả lời của con (tối thiểu khoảng {question.writingGuide.minSentences} câu):
              </label>
              <span className="text-xs font-bold text-slate-500">
                {typeof value === 'string' && value.trim()
                  ? `${value.trim().split(/\s+/).filter(Boolean).length} từ`
                  : '0 từ'}
              </span>
            </div>
            <textarea
              id={`writing-${question.id}`}
              rows={5}
              disabled={disabled}
              value={typeof value === 'string' ? value : ''}
              onChange={(e) => onChange(e.target.value)}
              placeholder="Con hãy viết câu văn trọn vẹn, viết hoa chữ cái đầu và có dấu chấm cuối câu nhé..."
              className="w-full p-4 rounded-2xl border-2 border-slate-300 bg-white focus:border-sky-600 text-base leading-relaxed text-slate-900 disabled:bg-slate-50"
            />
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowSampleWriting((v) => !v)}
              className="text-xs sm:text-sm font-bold text-orange-800 bg-orange-50 hover:bg-orange-100 border border-orange-200 px-3.5 py-1.5 rounded-xl cursor-pointer"
            >
              {showSampleWriting ? 'Ẩn đoạn viết tham khảo' : 'Xem ví dụ tham khảo (chỉ dùng để gợi ý, không chép nguyên văn)'}
            </button>
            {showSampleWriting && (
              <div className="mt-2 notebook-paper p-4 rounded-2xl border-2 border-amber-200 text-sm text-slate-800 leading-relaxed space-y-1">
                <p className="font-extrabold text-amber-950">Đoạn tham khảo tự biên soạn:</p>
                <p>{question.writingGuide.sampleParagraph}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {question.type === 'matching' && (
        <div className="space-y-3">
          <p className="text-sm font-semibold text-slate-600">
            Chọn ý ở cột phải tương ứng với từng mục bên trái:
          </p>
          <div className="space-y-2.5">
            {(question.matchingPairs ?? []).map((pair, idx) => {
              const selectedRight = matchingMap[pair.id] ?? '';
              const pairCorrect =
                feedbackState?.checked &&
                selectedRight.trim().toLowerCase() === pair.right.trim().toLowerCase();
              const pairWrong = feedbackState?.checked && !pairCorrect;

              return (
                <div
                  key={pair.id}
                  className={`p-3 sm:p-3.5 rounded-2xl border-2 flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4 ${
                    pairCorrect
                      ? 'bg-emerald-50 border-emerald-400'
                      : pairWrong
                        ? 'bg-rose-50 border-rose-300'
                        : 'bg-white border-slate-200'
                  }`}
                >
                  <div className="sm:w-1/2 font-bold text-slate-900 flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-sky-100 text-sky-900 text-xs font-extrabold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span>{pair.left}</span>
                  </div>
                  <div className="sm:w-1/2">
                    <label htmlFor={`match-${question.id}-${pair.id}`} className="sr-only">
                      Chọn cặp cho {pair.left}
                    </label>
                    <select
                      id={`match-${question.id}-${pair.id}`}
                      disabled={disabled}
                      value={selectedRight}
                      onChange={(e) => {
                        onChange({
                          ...matchingMap,
                          [pair.id]: e.target.value,
                        });
                      }}
                      className="w-full px-3 py-2.5 rounded-xl border-2 border-slate-300 bg-slate-50 focus:bg-white focus:border-sky-600 text-sm sm:text-base font-semibold text-slate-800"
                    >
                      <option value="">-- Chọn đáp án nối --</option>
                      {rightChoices.map((rc) => (
                        <option key={rc} value={rc}>
                          {rc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {question.type === 'ordering' && (
        <div className="space-y-2.5">
          <p className="text-sm font-semibold text-slate-600">
            Nhấn nút mũi tên Lên / Xuống để sắp xếp đúng thứ tự từ trên xuống dưới:
          </p>
          <div className="space-y-2">
            {orderedList.map((item, idx) => (
              <div
                key={`${item}-${idx}`}
                className="p-3 rounded-2xl border-2 border-slate-200 bg-white flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span className="w-7 h-7 rounded-xl bg-sky-100 text-sky-900 font-display font-extrabold text-sm flex items-center justify-center shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-slate-800">{item}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={disabled || idx === 0}
                    onClick={() => moveOrderingItem(idx, -1)}
                    aria-label={`Đưa "${item}" lên trên`}
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-100 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowUp className="w-4 h-4 text-slate-700" />
                  </button>
                  <button
                    type="button"
                    disabled={disabled || idx === orderedList.length - 1}
                    onClick={() => moveOrderingItem(idx, 1)}
                    aria-label={`Đưa "${item}" xuống dưới`}
                    className="p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-sky-100 disabled:opacity-35 cursor-pointer disabled:cursor-default"
                  >
                    <ArrowDown className="w-4 h-4 text-slate-700" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
