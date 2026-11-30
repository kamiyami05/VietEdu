import { AchievementBadge } from '../types/curriculum';

export interface GardenStage {
  level: number;
  name: string;
  minXp: number;
  description: string;
  emoji: string;
}

export const GARDEN_STAGES: GardenStage[] = [
  {
    level: 1,
    name: 'Mảnh đất Hạt giống',
    minXp: 0,
    description: 'Bạn nhỏ mới bước vào khu vườn tri thức cùng Sóc Bông!',
    emoji: '🌱',
  },
  {
    level: 2,
    name: 'Vườn Chồi non',
    minXp: 80,
    description: 'Những mầm xanh đầu tiên đã vươn lên từ sự chăm chỉ mỗi ngày.',
    emoji: '🌿',
  },
  {
    level: 3,
    name: 'Vườn Hướng dương',
    minXp: 200,
    description: 'Tri thức tỏa nắng! Con đã làm quen nhiều môn học lớp 3.',
    emoji: '🌻',
  },
  {
    level: 4,
    name: 'Cây Tri thức Sum suê',
    minXp: 400,
    description: 'Học đều, sửa lỗi kĩ — cây tri thức của con thật vững vàng!',
    emoji: '🌳',
  },
  {
    level: 5,
    name: 'Khu rừng Sóc Bông',
    minXp: 700,
    description: 'Nhà thám hiểm nhỏ xuất sắc của Vườn Tri Thức Lớp 3!',
    emoji: '🏕️',
  },
];

export function getGardenStage(xp: number): {
  current: GardenStage;
  next: GardenStage | null;
  progressPercent: number;
} {
  let current = GARDEN_STAGES[0];
  let next: GardenStage | null = GARDEN_STAGES[1] ?? null;

  for (let i = 0; i < GARDEN_STAGES.length; i++) {
    if (xp >= GARDEN_STAGES[i].minXp) {
      current = GARDEN_STAGES[i];
      next = GARDEN_STAGES[i + 1] ?? null;
    }
  }

  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }

  const span = next.minXp - current.minXp;
  const gained = xp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((gained / span) * 100)));
  return { current, next, progressPercent };
}

export const ACHIEVEMENT_BADGES: AchievementBadge[] = [
  {
    id: 'first-lesson',
    title: 'Bước chân đầu tiên',
    description: 'Hoàn thành bài học lý thuyết đầu tiên trong Vườn Tri Thức.',
    icon: '🌱',
    category: 'explorer',
  },
  {
    id: 'first-practice',
    title: 'Ong chăm làm bài',
    description: 'Hoàn thành lượt luyện tập đầu tiên và xem lời giải chi tiết.',
    icon: '🐝',
    category: 'mastery',
  },
  {
    id: 'mistake-fixer',
    title: 'Dũng cảm sửa lỗi',
    description: 'Thử lại câu tương tự thành công sau khi từng trả lời nhầm.',
    icon: '🛠️',
    category: 'review',
  },
  {
    id: 'streak-3',
    title: 'Ngọn lửa nhỏ 3 ngày',
    description: 'Giữ thói quen ôn tập đều đặn 3 ngày liên tiếp.',
    icon: '🔥',
    category: 'streak',
  },
  {
    id: 'streak-7',
    title: 'Bền bỉ cả tuần',
    description: 'Duy trì chuỗi học tập 7 ngày liên tiếp không bỏ cuộc.',
    icon: '🌟',
    category: 'streak',
  },
  {
    id: 'core-explorer',
    title: 'Khám phá 3 môn trọng tâm',
    description: 'Hoàn thành ít nhất 1 bài luyện tập ở cả Toán, Tiếng Việt và Tiếng Anh.',
    icon: '🧭',
    category: 'explorer',
  },
  {
    id: 'steady-mastery',
    title: 'Hiểu sâu nhớ kĩ',
    description: 'Đạt từ 80% trở lên ở 3 bài luyện tập khác nhau.',
    icon: '🏆',
    category: 'mastery',
  },
  {
    id: 'test-finisher',
    title: 'Sẵn sàng thử sức',
    description: 'Hoàn thành một bài Kiểm tra định kỳ từ đầu đến cuối.',
    icon: '📝',
    category: 'mastery',
  },
];
