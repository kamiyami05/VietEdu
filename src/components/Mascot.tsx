export type MascotMood = 'happy' | 'thinking' | 'cheering' | 'encouraging';

export function Mascot({
  mood = 'happy',
  message,
  size = 84,
}: {
  mood?: MascotMood;
  message?: string;
  size?: number;
}) {
  return (
    <div className="flex items-center gap-3.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 96 96"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Bé Sóc Bông – linh vật đồng hành của Vườn Tri Thức Lớp 3"
        className="shrink-0"
      >
        {/* Fluffy squirrel tail */}
        <path
          d="M68 74C84 70 90 52 84 36C79 25 66 26 63 36C61 43 66 50 62 58Z"
          fill="#EA580C"
          stroke="#9A3412"
          strokeWidth="2.5"
        />
        <path
          d="M72 64C80 58 82 44 76 35"
          stroke="#FED7AA"
          strokeWidth="4"
          strokeLinecap="round"
        />
        {/* Body */}
        <ellipse cx="46" cy="67" rx="20" ry="18" fill="#F97316" stroke="#9A3412" strokeWidth="2.5" />
        <ellipse cx="46" cy="69" rx="12" ry="13" fill="#FFF7ED" />
        {/* Green explorer neckerchief */}
        <path d="M31 54Q46 63 61 54L56 62Q46 67 36 62Z" fill="#16A34A" stroke="#14532D" strokeWidth="1.5" />
        {/* Ears */}
        <ellipse cx="32" cy="24" rx="6" ry="10" transform="rotate(-14 32 24)" fill="#EA580C" stroke="#9A3412" strokeWidth="2.5" />
        <ellipse cx="58" cy="24" rx="6" ry="10" transform="rotate(14 58 24)" fill="#EA580C" stroke="#9A3412" strokeWidth="2.5" />
        <ellipse cx="32" cy="24" rx="2.5" ry="5" transform="rotate(-14 32 24)" fill="#FED7AA" />
        <ellipse cx="58" cy="24" rx="2.5" ry="5" transform="rotate(14 58 24)" fill="#FED7AA" />
        {/* Head */}
        <circle cx="45" cy="39" r="19" fill="#FB923C" stroke="#9A3412" strokeWidth="2.5" />
        {/* Cheeks */}
        <circle cx="32" cy="43" r="3.5" fill="#FDBA74" />
        <circle cx="58" cy="43" r="3.5" fill="#FDBA74" />
        {/* Eyes */}
        {mood === 'cheering' ? (
          <>
            <path d="M34 37Q37 33 40 37" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M50 37Q53 33 56 37" stroke="#0F172A" strokeWidth="2.5" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="37" cy="36" r="3" fill="#0F172A" />
            <circle cx="53" cy="36" r="3" fill="#0F172A" />
            <circle cx="38" cy="35" r="1" fill="#FFFFFF" />
            <circle cx="54" cy="35" r="1" fill="#FFFFFF" />
          </>
        )}
        {/* Nose & Mouth */}
        <ellipse cx="45" cy="41" rx="2.8" ry="2" fill="#431407" />
        {mood === 'thinking' ? (
          <path d="M42 46H48" stroke="#431407" strokeWidth="2.2" strokeLinecap="round" />
        ) : (
          <path d="M40 45Q45 50 50 45" stroke="#431407" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        )}
        {/* Little leaf badge or raised paw */}
        {mood === 'cheering' && (
          <circle cx="23" cy="56" r="5" fill="#FB923C" stroke="#9A3412" strokeWidth="2" />
        )}
        {mood === 'encouraging' && (
          <path d="M62 56L70 48" stroke="#EA580C" strokeWidth="5" strokeLinecap="round" />
        )}
      </svg>

      {message && (
        <div className="relative bg-white border-2 border-emerald-200 rounded-2xl px-4 py-2.5 shadow-sm text-sm sm:text-base text-slate-800">
          <span className="font-bold text-emerald-700 mr-1.5">Sóc Bông:</span>
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
