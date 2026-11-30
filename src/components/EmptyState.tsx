import { RefreshCw } from 'lucide-react';
import { Mascot } from './Mascot';

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="card-garden p-6 sm:p-8 text-center max-w-xl mx-auto">
      <div className="flex justify-center mb-3">
        <Mascot mood="encouraging" size={76} />
      </div>
      <h3 className="font-display font-extrabold text-xl text-slate-900 mb-2">{title}</h3>
      <p className="text-slate-600 mb-5">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="btn-tactile inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold border border-sky-800 cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function LoadingState({ message = 'Đang chuẩn bị bài học cho con...' }: { message?: string }) {
  return (
    <div className="card-garden p-8 text-center max-w-md mx-auto my-8" role="status" aria-live="polite">
      <RefreshCw className="w-8 h-8 text-sky-600 animate-spin mx-auto mb-3" />
      <p className="font-bold text-slate-700">{message}</p>
    </div>
  );
}
