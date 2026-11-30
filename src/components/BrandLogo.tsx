import {
  Activity,
  BookOpen,
  Calculator,
  Compass,
  HeartHandshake,
  Languages,
  Laptop,
  Palette,
  Sprout,
} from 'lucide-react';
import { Subject } from '../types/curriculum';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width="42"
        height="42"
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Warm sun */}
        <circle cx="24" cy="14" r="9" fill="#FDBA74" />
        <circle cx="24" cy="14" r="6" fill="#EA580C" />
        {/* Sprout stem & leaves */}
        <path
          d="M24 31V18"
          stroke="#15803D"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M24 23C18.5 23 15 19.5 15 14.5C20 14.5 24 17.5 24 23Z"
          fill="#22C55E"
        />
        <path
          d="M24 21C29.5 21 33 17.5 33 12.5C28 12.5 24 15.5 24 21Z"
          fill="#16A34A"
        />
        {/* Open book */}
        <path
          d="M8 29C8 27.3 9.4 26 11.2 26C16.5 26 21.3 27.5 24 30C26.7 27.5 31.5 26 36.8 26C38.6 26 40 27.3 40 29V38.5C40 40 38.8 41 37.3 41C31.8 40.7 26.8 41.8 24 43.5C21.2 41.8 16.2 40.7 10.7 41C9.2 41 8 40 8 38.5V29Z"
          fill="#2563EB"
          stroke="#1E40AF"
          strokeWidth="2"
        />
        <path d="M24 30V43" stroke="#93C5FD" strokeWidth="2" strokeLinecap="round" />
        <path d="M12 31.5H19" stroke="#DBEAFE" strokeWidth="2" strokeLinecap="round" />
        <path d="M29 31.5H36" stroke="#DBEAFE" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <div className="leading-tight whitespace-nowrap">
        <span className="font-display font-black text-slate-900 text-base sm:text-lg tracking-tight block">
          Vườn Tri Thức
        </span>
        {!compact && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
            Lớp 3 • Miễn phí
          </span>
        )}
      </div>
    </div>
  );
}

export function SubjectIcon({
  iconName,
  className = 'w-6 h-6',
}: {
  iconName: Subject['iconName'];
  className?: string;
}) {
  switch (iconName) {
    case 'calculator':
      return <Calculator className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'languages':
      return <Languages className={className} />;
    case 'sprout':
      return <Sprout className={className} />;
    case 'heart-handshake':
      return <HeartHandshake className={className} />;
    case 'laptop':
      return <Laptop className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'compass':
      return <Compass className={className} />;
  }
}
