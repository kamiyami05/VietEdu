import { DiagramSpec } from '../types/curriculum';

export function DiagramRenderer({ spec }: { spec: DiagramSpec }) {
  return (
    <div className="my-4 p-4 rounded-2xl bg-sky-50/70 border-2 border-sky-200 flex flex-col items-center justify-center">
      {spec.kind === 'clock' && <ClockSvg hour={spec.hour} minute={spec.minute} />}
      {spec.kind === 'fraction' && (
        <FractionSvg numerator={spec.numerator} denominator={spec.denominator} shape={spec.shape} />
      )}
      {spec.kind === 'rectangle' && (
        <RectangleSvg widthCm={spec.widthCm} heightCm={spec.heightCm} />
      )}
      {spec.kind === 'square' && <SquareSvg sideCm={spec.sideCm} />}
      {spec.kind === 'triangle' && <TriangleSvg sidesCm={spec.sidesCm} />}
      {spec.kind === 'angle' && <AngleSvg angleType={spec.angleType} vertexLabel={spec.vertexLabel} />}
      {spec.kind === 'circle-geo' && (
        <CircleGeoSvg radiusCm={spec.radiusCm} showDiameter={spec.showDiameter} />
      )}
      {spec.kind === 'segment-midpoint' && (
        <SegmentMidpointSvg
          left={spec.left}
          mid={spec.mid}
          right={spec.right}
          totalCm={spec.totalCm}
        />
      )}
      {spec.kind === 'thermometer' && <ThermometerSvg celsius={spec.celsius} />}
      {spec.kind === 'english-vocab' && (
        <EnglishVocabSvg icon={spec.icon} word={spec.word} caption={spec.caption} />
      )}
      {spec.kind === 'plant-parts' && <PlantPartsSvg />}
      {spec.kind === 'traffic-sign' && <TrafficSignSvg signType={spec.signType} />}
      {spec.kind === 'computer-parts' && <ComputerPartsSvg highlight={spec.highlight} />}
      {spec.kind === 'compass' && <CompassSvg highlight={spec.highlight} />}
    </div>
  );
}

function ClockSvg({ hour, minute }: { hour: number; minute: number }) {
  const minuteDeg = minute * 6;
  const hourDeg = (hour % 12) * 30 + minute * 0.5;
  const numbers = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

  return (
    <svg
      width="170"
      height="170"
      viewBox="0 0 160 160"
      role="img"
      aria-label={`Đồng hồ kim chỉ ${hour} giờ ${minute} phút`}
    >
      <circle cx="80" cy="80" r="72" fill="#FFFFFF" stroke="#2563EB" strokeWidth="6" />
      <circle cx="80" cy="80" r="64" fill="#F8FAFC" stroke="#DBEAFE" strokeWidth="2" />
      {numbers.map((n, idx) => {
        const angle = (idx * 30 - 90) * (Math.PI / 180);
        const x = 80 + Math.cos(angle) * 51;
        const y = 80 + Math.sin(angle) * 51 + 4;
        return (
          <text
            key={n}
            x={x}
            y={y}
            textAnchor="middle"
            className="font-display font-bold fill-slate-800"
            fontSize="13"
          >
            {n}
          </text>
        );
      })}
      {/* Hour hand */}
      <line
        x1="80"
        y1="80"
        x2="80"
        y2="46"
        stroke="#0F172A"
        strokeWidth="5"
        strokeLinecap="round"
        transform={`rotate(${hourDeg} 80 80)`}
      />
      {/* Minute hand */}
      <line
        x1="80"
        y1="80"
        x2="80"
        y2="28"
        stroke="#EA580C"
        strokeWidth="3.5"
        strokeLinecap="round"
        transform={`rotate(${minuteDeg} 80 80)`}
      />
      <circle cx="80" cy="80" r="5" fill="#2563EB" />
    </svg>
  );
}

function FractionSvg({
  numerator,
  denominator,
}: {
  numerator: number;
  denominator: number;
  shape?: 'circle' | 'bar';
}) {
  const totalWidth = 240;
  const cellW = totalWidth / denominator;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg
        width="260"
        height="72"
        viewBox="0 0 260 72"
        role="img"
        aria-label={`Băng giấy chia thành ${denominator} phần bằng nhau, tô màu ${numerator} phần`}
      >
        {Array.from({ length: denominator }).map((_, idx) => (
          <rect
            key={idx}
            x={10 + idx * cellW}
            y={14}
            width={cellW}
            height={44}
            fill={idx < numerator ? '#FB923C' : '#FFFFFF'}
            stroke="#1E40AF"
            strokeWidth="2.5"
          />
        ))}
      </svg>
      <span className="text-xs font-semibold text-slate-600">
        Băng giấy được chia thành {denominator} phần bằng nhau
      </span>
    </div>
  );
}

function RectangleSvg({ widthCm, heightCm }: { widthCm: number; heightCm: number }) {
  return (
    <svg
      width="240"
      height="135"
      viewBox="0 0 240 135"
      role="img"
      aria-label={`Hình chữ nhật dài ${widthCm} cm, rộng ${heightCm} cm`}
    >
      <rect x="35" y="25" width="160" height="82" fill="#DBEAFE" stroke="#2563EB" strokeWidth="3" rx="3" />
      <rect x="35" y="25" width="12" height="12" fill="none" stroke="#2563EB" strokeWidth="2" />
      <text x="115" y="18" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
        {widthCm} cm
      </text>
      <text x="210" y="70" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
        {heightCm} cm
      </text>
    </svg>
  );
}

function SquareSvg({ sideCm }: { sideCm: number }) {
  return (
    <svg
      width="180"
      height="150"
      viewBox="0 0 180 150"
      role="img"
      aria-label={`Hình vuông có cạnh dài ${sideCm} cm`}
    >
      <rect x="40" y="25" width="95" height="95" fill="#DCFCE7" stroke="#15803D" strokeWidth="3" rx="3" />
      <rect x="40" y="25" width="12" height="12" fill="none" stroke="#15803D" strokeWidth="2" />
      <text x="87" y="18" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
        {sideCm} cm
      </text>
      <text x="155" y="76" textAnchor="middle" fontSize="14" fontWeight="700" fill="#0F172A">
        {sideCm} cm
      </text>
    </svg>
  );
}

function TriangleSvg({ sidesCm }: { sidesCm: [number, number, number] }) {
  return (
    <svg
      width="220"
      height="150"
      viewBox="0 0 220 150"
      role="img"
      aria-label={`Hình tam giác có độ dài 3 cạnh ${sidesCm.join(' cm, ')} cm`}
    >
      <polygon points="110,20 35,120 185,120" fill="#FEF3C7" stroke="#D97706" strokeWidth="3" strokeLinejoin="round" />
      <text x="58" y="65" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">
        {sidesCm[0]} cm
      </text>
      <text x="162" y="65" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">
        {sidesCm[1]} cm
      </text>
      <text x="110" y="140" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">
        {sidesCm[2]} cm
      </text>
    </svg>
  );
}

function AngleSvg({
  angleType,
  vertexLabel = 'O',
}: {
  angleType: 'right' | 'acute' | 'obtuse';
  vertexLabel?: string;
}) {
  const x2 = angleType === 'right' ? 50 : angleType === 'acute' ? 110 : 25;
  return (
    <svg width="180" height="130" viewBox="0 0 180 130" role="img" aria-label={`Góc đỉnh ${vertexLabel}`}>
      <line x1="50" y1="100" x2="150" y2="100" stroke="#2563EB" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="50" y1="100" x2={x2} y2="25" stroke="#2563EB" strokeWidth="3.5" strokeLinecap="round" />
      {angleType === 'right' && (
        <rect x="50" y="84" width="16" height="16" fill="#FED7AA" stroke="#EA580C" strokeWidth="2.5" />
      )}
      <circle cx="50" cy="100" r="4" fill="#EA580C" />
      <text x="36" y="112" fontSize="14" fontWeight="800" fill="#0F172A">
        {vertexLabel}
      </text>
    </svg>
  );
}

function CircleGeoSvg({ radiusCm, showDiameter }: { radiusCm: number; showDiameter?: boolean }) {
  return (
    <svg
      width="190"
      height="160"
      viewBox="0 0 190 160"
      role="img"
      aria-label={`Hình tròn tâm O bán kính OM bằng ${radiusCm} cm`}
    >
      <circle cx="95" cy="80" r="58" fill="#FFFFFF" stroke="#2563EB" strokeWidth="3" />
      {showDiameter && (
        <line x1="37" y1="80" x2="153" y2="80" stroke="#16A34A" strokeWidth="2.5" strokeDasharray="5 3" />
      )}
      <line x1="95" y1="80" x2="136" y2="39" stroke="#EA580C" strokeWidth="3" />
      <circle cx="95" cy="80" r="4" fill="#0F172A" />
      <text x="86" y="72" fontSize="13" fontWeight="800" fill="#0F172A">O</text>
      <text x="142" y="38" fontSize="13" fontWeight="800" fill="#EA580C">M</text>
      <text x="103" y="54" fontSize="12" fontWeight="700" fill="#EA580C">{radiusCm} cm</text>
      {showDiameter && (
        <>
          <text x="23" y="84" fontSize="13" fontWeight="800" fill="#15803D">A</text>
          <text x="158" y="84" fontSize="13" fontWeight="800" fill="#15803D">B</text>
        </>
      )}
    </svg>
  );
}

function SegmentMidpointSvg({
  left,
  mid,
  right,
  totalCm,
}: {
  left: string;
  mid: string;
  right: string;
  totalCm: number;
}) {
  return (
    <svg
      width="260"
      height="95"
      viewBox="0 0 260 95"
      role="img"
      aria-label={`Đoạn thẳng ${left}${right} dài ${totalCm} cm có trung điểm ${mid}`}
    >
      <line x1="30" y1="45" x2="230" y2="45" stroke="#2563EB" strokeWidth="4" strokeLinecap="round" />
      <circle cx="30" cy="45" r="5" fill="#0F172A" />
      <circle cx="130" cy="45" r="5" fill="#EA580C" />
      <circle cx="230" cy="45" r="5" fill="#0F172A" />
      <text x="26" y="30" fontSize="14" fontWeight="800" fill="#0F172A">{left}</text>
      <text x="125" y="30" fontSize="14" fontWeight="800" fill="#EA580C">{mid}</text>
      <text x="225" y="30" fontSize="14" fontWeight="800" fill="#0F172A">{right}</text>
      <path d="M30 62 Q130 82 230 62" fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="4 3" />
      <text x="130" y="86" textAnchor="middle" fontSize="13" fontWeight="700" fill="#0F172A">
        {totalCm} cm
      </text>
    </svg>
  );
}

function ThermometerSvg({ celsius }: { celsius: number }) {
  // Scale 0 to 40°C mapped from y=130 to y=25
  const clamped = Math.max(0, Math.min(40, celsius));
  const topY = 130 - (clamped / 40) * 100;
  return (
    <svg width="150" height="175" viewBox="0 0 150 175" role="img" aria-label={`Nhiệt kế chỉ ${celsius} độ C`}>
      <rect x="44" y="18" width="22" height="122" rx="11" fill="#FFFFFF" stroke="#334155" strokeWidth="3" />
      <circle cx="55" cy="145" r="16" fill="#EF4444" stroke="#334155" strokeWidth="3" />
      <rect x="50" y={topY} width="10" height={140 - topY} fill="#EF4444" />
      {[0, 10, 20, 30, 40].map((mark) => {
        const y = 130 - (mark / 40) * 100;
        return (
          <g key={mark}>
            <line x1="68" y1={y} x2="78" y2={y} stroke="#334155" strokeWidth="2" />
            <text x="83" y={y + 4} fontSize="12" fontWeight="700" fill="#0F172A">
              {mark}°C
            </text>
          </g>
        );
      })}
      {/* Highlight tick at actual celsius */}
      <line x1="66" y1={topY} x2="82" y2={topY} stroke="#EA580C" strokeWidth="2.5" />
      <text x="85" y={topY + 4} fontSize="12" fontWeight="800" fill="#EA580C">
        ← {celsius}°C
      </text>
    </svg>
  );
}

function EnglishVocabSvg({ icon, caption }: { icon: string; word: string; caption?: string }) {
  return (
    <div className="flex flex-col items-center gap-2">
      {icon === 'pencil' ? (
        <svg width="140" height="90" viewBox="0 0 140 90" role="img" aria-label="Cây bút chì màu vàng">
          <g transform="rotate(-18 70 45)">
            <rect x="25" y="34" width="76" height="22" rx="3" fill="#FACC15" stroke="#854D0E" strokeWidth="2.5" />
            <rect x="18" y="34" width="12" height="22" rx="3" fill="#F472B6" stroke="#854D0E" strokeWidth="2.5" />
            <polygon points="101,34 123,45 101,56" fill="#FDE68A" stroke="#854D0E" strokeWidth="2.5" />
            <polygon points="114,40 123,45 114,50" fill="#0F172A" />
          </g>
        </svg>
      ) : (
        <svg width="120" height="100" viewBox="0 0 120 100" role="img" aria-label="Chú mèo nhỏ">
          <polygon points="34,34 40,14 52,28" fill="#FDBA74" stroke="#9A3412" strokeWidth="2.5" />
          <polygon points="86,34 80,14 68,28" fill="#FDBA74" stroke="#9A3412" strokeWidth="2.5" />
          <circle cx="60" cy="52" r="28" fill="#FED7AA" stroke="#9A3412" strokeWidth="2.5" />
          <circle cx="49" cy="48" r="3.5" fill="#0F172A" />
          <circle cx="71" cy="48" r="3.5" fill="#0F172A" />
          <polygon points="56,56 64,56 60,61" fill="#F43F5E" />
          <path d="M52 64 Q60 70 68 64" stroke="#9A3412" strokeWidth="2" fill="none" strokeLinecap="round" />
          <line x1="25" y1="52" x2="40" y2="54" stroke="#9A3412" strokeWidth="2" />
          <line x1="25" y1="60" x2="40" y2="59" stroke="#9A3412" strokeWidth="2" />
          <line x1="80" y1="54" x2="95" y2="52" stroke="#9A3412" strokeWidth="2" />
          <line x1="80" y1="59" x2="95" y2="60" stroke="#9A3412" strokeWidth="2" />
        </svg>
      )}
      {caption && <span className="text-xs font-semibold text-slate-600">{caption}</span>}
    </div>
  );
}

function PlantPartsSvg() {
  return (
    <svg width="220" height="165" viewBox="0 0 220 165" role="img" aria-label="Sơ đồ các bộ phận của cây xanh">
      {/* Soil line */}
      <rect x="20" y="114" width="180" height="40" rx="8" fill="#D6D3D1" />
      {/* Roots */}
      <path d="M110 114 L92 142 M110 114 L110 148 M110 114 L128 140" stroke="#78350F" strokeWidth="3" strokeLinecap="round" />
      {/* Stem */}
      <line x1="110" y1="114" x2="110" y2="42" stroke="#15803D" strokeWidth="5" strokeLinecap="round" />
      {/* Leaves */}
      <ellipse cx="86" cy="78" rx="18" ry="9" transform="rotate(-20 86 78)" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
      <ellipse cx="134" cy="68" rx="18" ry="9" transform="rotate(20 134 68)" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
      {/* Flower */}
      <circle cx="110" cy="34" r="14" fill="#FACC15" stroke="#EA580C" strokeWidth="2.5" />
      <circle cx="110" cy="34" r="6" fill="#EA580C" />
      {/* Labels */}
      <text x="155" y="38" fontSize="12" fontWeight="700" fill="#0F172A">Hoa</text>
      <text x="158" y="72" fontSize="12" fontWeight="700" fill="#0F172A">Lá</text>
      <text x="155" y="102" fontSize="12" fontWeight="700" fill="#0F172A">Thân</text>
      <text x="155" y="138" fontSize="12" fontWeight="700" fill="#78350F">Rễ (dưới đất)</text>
    </svg>
  );
}

function TrafficSignSvg({ signType }: { signType: 'stop' | 'pedestrian' | 'no-entry' | 'school-zone' }) {
  if (signType === 'pedestrian') {
    return (
      <svg width="110" height="110" viewBox="0 0 110 110" role="img" aria-label="Biển báo chỉ dẫn người đi bộ sang ngang">
        <rect x="10" y="10" width="90" height="90" rx="10" fill="#2563EB" stroke="#1E3A8A" strokeWidth="3" />
        <polygon points="55,22 20,86 90,86" fill="#FFFFFF" />
        <circle cx="55" cy="44" r="5" fill="#0F172A" />
        <path d="M55 50 L55 66 M55 55 L46 62 M55 55 L64 60 M55 66 L48 79 M55 66 L63 79" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  if (signType === 'stop') {
    return (
      <svg width="110" height="110" viewBox="0 0 110 110" role="img" aria-label="Biển báo Dừng lại STOP">
        <polygon points="36,12 74,12 98,36 98,74 74,98 36,98 12,74 12,36" fill="#DC2626" stroke="#991B1B" strokeWidth="3" />
        <text x="55" y="62" textAnchor="middle" fontSize="22" fontWeight="900" fill="#FFFFFF">
          STOP
        </text>
      </svg>
    );
  }
  if (signType === 'school-zone') {
    return (
      <svg width="110" height="110" viewBox="0 0 110 110" role="img" aria-label="Biển báo nguy hiểm gần trường học">
        <polygon points="55,14 96,92 14,92" fill="#FACC15" stroke="#DC2626" strokeWidth="6" strokeLinejoin="round" />
        <circle cx="48" cy="52" r="5" fill="#0F172A" />
        <circle cx="64" cy="56" r="4" fill="#0F172A" />
        <path d="M48 58 L48 74 M48 64 L41 72 M48 64 L55 72 M64 61 L64 75" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg width="110" height="110" viewBox="0 0 110 110" role="img" aria-label="Biển báo cấm đi ngược chiều">
      <circle cx="55" cy="55" r="45" fill="#DC2626" stroke="#991B1B" strokeWidth="3" />
      <rect x="24" y="47" width="62" height="16" rx="3" fill="#FFFFFF" />
    </svg>
  );
}

function ComputerPartsSvg({ highlight }: { highlight?: 'monitor' | 'keyboard' | 'mouse' | 'cpu' }) {
  return (
    <svg width="260" height="135" viewBox="0 0 260 135" role="img" aria-label="Sơ đồ 4 bộ phận cơ bản của máy tính để bàn">
      {/* Monitor */}
      <rect x="30" y="18" width="96" height="62" rx="6" fill={highlight === 'monitor' ? '#FDE68A' : '#E2E8F0'} stroke="#1E293B" strokeWidth="2.5" />
      <rect x="38" y="26" width="80" height="46" rx="3" fill="#BAE6FD" />
      <rect x="68" y="80" width="20" height="10" fill="#64748B" />
      <rect x="54" y="90" width="48" height="6" rx="2" fill="#475569" />
      {/* CPU Tower */}
      <rect x="142" y="20" width="38" height="76" rx="5" fill={highlight === 'cpu' ? '#FDE68A' : '#CBD5E1'} stroke="#1E293B" strokeWidth="2.5" />
      <circle cx="161" cy="78" r="4" fill="#22C55E" />
      {/* Keyboard */}
      <rect x="28" y="102" width="104" height="22" rx="4" fill={highlight === 'keyboard' ? '#FDE68A' : '#E2E8F0'} stroke="#1E293B" strokeWidth="2.5" />
      {/* Mouse (highlighted) */}
      <rect
        x="196"
        y="74"
        width="32"
        height="46"
        rx="16"
        fill={highlight === 'mouse' ? '#FDBA74' : '#FFFFFF'}
        stroke={highlight === 'mouse' ? '#EA580C' : '#1E293B'}
        strokeWidth="3"
      />
      <line x1="212" y1="74" x2="212" y2="94" stroke="#9A3412" strokeWidth="2" />
      {highlight === 'mouse' && (
        <text x="212" y="64" textAnchor="middle" fontSize="12" fontWeight="800" fill="#EA580C">
          ?
        </text>
      )}
    </svg>
  );
}

function CompassSvg({ highlight }: { highlight?: 'Bac' | 'Nam' | 'Dong' | 'Tay' }) {
  return (
    <svg width="160" height="160" viewBox="0 0 160 160" role="img" aria-label="La bàn chỉ 4 hướng Đông Tây Nam Bắc">
      <circle cx="80" cy="80" r="62" fill="#FFFFFF" stroke="#059669" strokeWidth="3.5" />
      <line x1="80" y1="30" x2="80" y2="130" stroke="#CBD5E1" strokeWidth="2" />
      <line x1="30" y1="80" x2="130" y2="80" stroke="#CBD5E1" strokeWidth="2" />
      <polygon points="80,35 72,80 88,80" fill="#DC2626" />
      <polygon points="80,125 72,80 88,80" fill="#94A3B8" />
      <text x="80" y="25" textAnchor="middle" fontSize="13" fontWeight="800" fill={highlight === 'Bac' ? '#EA580C' : '#0F172A'}>
        Bắc
      </text>
      <text x="80" y="148" textAnchor="middle" fontSize="13" fontWeight="800" fill={highlight === 'Nam' ? '#EA580C' : '#0F172A'}>
        Nam
      </text>
      <text x="139" y="84" textAnchor="middle" fontSize="13" fontWeight="800" fill={highlight === 'Dong' ? '#EA580C' : '#0F172A'}>
        Đông
      </text>
      <text x="20" y="84" textAnchor="middle" fontSize="13" fontWeight="800" fill={highlight === 'Tay' ? '#EA580C' : '#0F172A'}>
        Tây
      </text>
    </svg>
  );
}
