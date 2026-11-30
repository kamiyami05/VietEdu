export type SubjectGroup = 'core' | 'supporting' | 'supplementary';

export type SubjectId =
  | 'toan'
  | 'tieng-viet'
  | 'tieng-anh'
  | 'tnxh'
  | 'dao-duc'
  | 'tin-hoc-cong-nghe'
  | 'nghe-thuat'
  | 'the-chat'
  | 'trai-nghiem';

export type DifficultyLevel = 'nhan-biet' | 'thong-hieu' | 'van-dung' | 'thu-thach';

export type QuestionType =
  | 'single-choice'
  | 'true-false'
  | 'fill-blank'
  | 'matching'
  | 'ordering'
  | 'reading'
  | 'word-problem'
  | 'image-choice'
  | 'writing';

export type Semester = 'hk1' | 'hk2' | 'ca-nam';

export type DiagramSpec =
  | { kind: 'clock'; hour: number; minute: number; label?: string }
  | { kind: 'fraction'; numerator: number; denominator: number; shape?: 'circle' | 'bar' }
  | { kind: 'rectangle'; widthCm: number; heightCm: number; label?: string }
  | { kind: 'square'; sideCm: number; label?: string }
  | { kind: 'triangle'; sidesCm: [number, number, number]; label?: string }
  | { kind: 'angle'; angleType: 'right' | 'acute' | 'obtuse'; vertexLabel?: string }
  | { kind: 'circle-geo'; radiusCm: number; showDiameter?: boolean }
  | { kind: 'segment-midpoint'; left: string; mid: string; right: string; totalCm: number }
  | { kind: 'thermometer'; celsius: number }
  | { kind: 'english-vocab'; icon: string; word: string; caption?: string }
  | { kind: 'plant-parts' }
  | { kind: 'traffic-sign'; signType: 'stop' | 'pedestrian' | 'no-entry' | 'school-zone' }
  | { kind: 'computer-parts'; highlight?: 'monitor' | 'keyboard' | 'mouse' | 'cpu' }
  | { kind: 'compass'; highlight?: 'Bac' | 'Nam' | 'Dong' | 'Tay' };

export interface Subject {
  id: SubjectId;
  name: string;
  shortName: string;
  group: SubjectGroup;
  groupLabel: string;
  description: string;
  textbookReference: string;
  accentColor: string;
  bgSoft: string;
  borderSoft: string;
  textColor: string;
  badgeBg: string;
  iconName:
    | 'calculator'
    | 'book-open'
    | 'languages'
    | 'sprout'
    | 'heart-handshake'
    | 'laptop'
    | 'palette'
    | 'activity'
    | 'compass';
  skillTags: string[];
}

export interface Unit {
  id: string;
  subjectId: SubjectId;
  order: number;
  title: string;
  semester: Semester;
  skill: string;
  description: string;
  curriculumNote: string;
}

export interface LessonSection {
  title: string;
  body: string;
  highlight?: string;
}

export interface LessonExample {
  title: string;
  problem: string;
  steps: string[];
  conclusion: string;
  audioText?: string;
}

export interface LessonQuickCheck {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface Lesson {
  id: string;
  subjectId: SubjectId;
  unitId: string;
  order: number;
  title: string;
  semester: Semester;
  skill: string;
  objectives: string[];
  knowledgeChunks: LessonSection[];
  examples: LessonExample[];
  diagram?: DiagramSpec;
  rememberPoints: string[];
  quickChecks: LessonQuickCheck[];
  vocabList?: Array<{
    term: string;
    pronunciation?: string;
    meaningVi: string;
    example: string;
    exampleVi: string;
  }>;
  estimatedMinutes: number;
}

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface WritingRubricCriteria {
  content: string;
  structure: string;
  expression: string;
  spelling: string;
}

export interface WritingPromptSpec {
  promptTitle: string;
  outlineHints: string[];
  sampleParagraph: string;
  minSentences: number;
  minWords: number;
  keyIdeaKeywords: string[];
  rubric: WritingRubricCriteria;
}

export type SimilarTemplateSpec =
  | { kind: 'add-3digit'; min?: number; max?: number }
  | { kind: 'sub-3digit'; min?: number; max?: number }
  | { kind: 'find-unknown-add' }
  | { kind: 'find-unknown-mul-div' }
  | { kind: 'mul-table'; tableMin: number; tableMax: number }
  | { kind: 'div-table'; tableMin: number; tableMax: number }
  | { kind: 'div-remainder'; divisorMin: number; divisorMax: number }
  | { kind: 'expr-order' }
  | { kind: 'rect-perimeter' }
  | { kind: 'square-perimeter' }
  | { kind: 'rect-area' }
  | { kind: 'unit-length-mm' }
  | { kind: 'unit-mass-g' }
  | { kind: 'word-two-step-more' }
  | { kind: 'compare-10000' }
  | { kind: 'roman-numeral' };

export interface Question {
  id: string;
  subjectId: SubjectId;
  unitId: string;
  lessonId: string;
  difficulty: DifficultyLevel;
  type: QuestionType;
  topicTag: string;
  prompt: string;
  passageTitle?: string;
  passage?: string;
  diagram?: DiagramSpec;
  audioText?: string;
  hint?: string;
  options?: string[];
  /**
   * For single-choice, reading, image-choice: option string or index string;
   * For true-false: 'Đúng' | 'Sai';
   * For fill-blank / word-problem: accepted answer string(s);
   * For matching: serialized map or we match pairs directly;
   * For ordering: exact ordered array of items.
   */
  correctAnswer: string | string[];
  acceptedVariants?: string[];
  matchingPairs?: MatchingPair[];
  orderingItems?: string[];
  writingGuide?: WritingPromptSpec;
  explanation: string;
  solutionSteps?: string[];
  sourceNote: string;
  similarTemplate?: SimilarTemplateSpec;
  similarSiblingId?: string;
}

export interface AnswerRecord {
  questionId: string;
  userAnswer: string | string[] | Record<string, string>;
  isCorrect: boolean;
  answeredAt: string;
}

export type AttemptMode =
  | 'practice'
  | 'topic-quiz'
  | 'quick-sprint'
  | 'weak-review'
  | 'diagnostic'
  | 'comprehensive'
  | 'midterm'
  | 'final'
  | 'custom-test';

export interface Attempt {
  id: string;
  mode: AttemptMode;
  title: string;
  subjectId: SubjectId | 'mixed';
  lessonId?: string;
  difficultyFilter?: DifficultyLevel | 'all';
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  questionIds: string[];
  answers: AnswerRecord[];
  correctCount: number;
  totalCount: number;
  percentage: number;
  wrongQuestionIds: string[];
  xpEarned: number;
}

export interface ParentAssignment {
  id: string;
  subjectId: SubjectId;
  lessonId: string;
  lessonTitle: string;
  note: string;
  createdAt: string;
  completed: boolean;
  completedAt?: string;
}

export interface StudentProgress {
  schemaVersion: number;
  studentNickname: string;
  avatarColor: string;
  xp: number;
  streakDays: number;
  lastStudyDate: string | null;
  completedLessonIds: string[];
  viewedLessonIds: string[];
  practicedUnitIds: string[];
  /** Maps lessonId -> array of difficulties already attempted so higher levels unlock gently */
  attemptedDifficultiesByLesson: Record<string, DifficultyLevel[]>;
  attempts: Attempt[];
  /** QuestionId -> count of wrong answers not yet cleared by similar/retry mastery */
  wrongCountByQuestionId: Record<string, number>;
  /** QuestionIds the student has mastered via "Thử câu tương tự" or retry */
  masteredSimilarIds: string[];
  /** YYYY-MM-DD -> total study seconds tracked on that date */
  studySecondsByDate: Record<string, number>;
  /** YYYY-MM-DD -> array of completed daily quest ids */
  dailyQuestsCompletedByDate: Record<string, string[]>;
  parentAssignments: ParentAssignment[];
  earnedBadgeIds: string[];
  uiSettings: {
    largeText: boolean;
    soundEffects: boolean;
  };
}

export interface AchievementBadge {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'streak' | 'mastery' | 'explorer' | 'review';
}

export interface CurriculumMapEntry {
  id: string;
  subjectId: SubjectId;
  semester: Semester;
  chapterTitle: string;
  requiredOutcomes: string[];
  status: 'implemented' | 'partial' | 'planned';
  linkedUnitIds: string[];
  notes: string;
}
