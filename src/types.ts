export type ScopeId = 'mid1' | 'mid2' | 'final';
export type ScopeFilter = 'all' | ScopeId;
export type OptionKey = 'A' | 'B' | 'C' | 'D' | 'E';
export type NavTab = 'roadmap' | 'learn' | 'plan' | 'practice' | 'exams' | 'formulas';
export type ThemeMode = 'light' | 'dark';
export type DashboardTargetMode = 'all' | 'mid1' | 'mid2' | 'final' | 'last_x';
export type LearnerGoalTarget = 'all' | 'mid1' | 'mid2' | 'final';
export type SkillStudyStatus = 'not_started' | 'in_progress' | 'mastered';
export type PracticeSortOrder = 'recent' | 'priority';
export type RecencyFilter = 'all' | 'recent';

export interface VariableDef {
  symbol: string;
  nameAr: string;
  nameEn: string;
  unit: string;
  kind?: 'scalar' | 'vector' | 'constant';
}

export interface ConstantItem {
  symbol: string;
  nameAr: string;
  nameEn: string;
  valueTex: string;
}

export interface SkillTerm {
  en: string;
  ar: string;
  symbol?: string;
  unit?: string;
}

export interface SkillFormulaCard {
  labelAr: string;
  labelEn: string;
  tex: string;
  variables: VariableDef[];
}

export interface ChapterFoundation {
  summaryAr: string;
  keyPointsAr: string[];
  examFocusAr: string;
}

export interface SkillWorkedExample {
  problemAr: string;
  stepsAr: string[];
  answerAr: string;
}

export interface SkillFoundation {
  conceptAr: string;
  conceptEn?: string;
  stepsAr: string[];
  pitfallAr: string;
  terms?: SkillTerm[];
  formulaCards?: SkillFormulaCard[];
  example: SkillWorkedExample;
}

export interface LearnerProfile {
  name: string;
  goalTarget: LearnerGoalTarget;
  examDate?: string;
  dailyGoal: number;
  onboarded: boolean;
}

export interface ScopeConfig {
  id: ScopeId;
  titleAr: string;
  titleEn: string;
  chapters: string[];
  mockCount: number;
  durationMin: number;
}

export interface FormulaItem {
  label: string;
  labelAr?: string;
  labelEn?: string;
  tex: string;
  whenAr?: string;
  whenEn?: string;
  variables?: VariableDef[];
}

export interface ChapterInfo {
  id: string;
  code: string;
  scope: ScopeId;
  sections: string;
  hours: number;
  titleAr: string;
  titleEn: string;
  skillIds: string[];
  questionCount: number;
  repeatQuestionCount: number;
  mid1Count: number;
  mid2Count: number;
  finalCount: number;
  formulas: FormulaItem[];
  glossary?: VariableDef[];
  foundation?: ChapterFoundation;
}

export interface SkillInfo {
  id: string;
  chapterId: string;
  section: string;
  scope: ScopeId;
  titleAr: string;
  titleEn: string;
  formulas: string[];
  foundation?: SkillFoundation;
  allCount: number;
  allExamsCount?: number;
  allExamsRatePct?: number;
  mid1Count: number;
  mid2Count: number;
  finalCount: number;
  distinctFinals: number;
  chapterFinals?: number;
  finalProbabilityPct?: number;
  recentFinalCount: number;
  distinctRecentFinals: number;
  recentMid1Count: number;
  recentMid2Count: number;
  finalTier: 0 | 1 | 2 | 3 | 4;
  finalRank: number | null;
}

export interface MissingQuestionInfo {
  qNumber: number;
  reasonAr: string;
}

export interface ExamInfo {
  id: string;
  examType: ScopeId;
  term: string;
  titleAr: string;
  titleEn: string;
  questionCount: number;
  expectedCount?: number;
  missingQuestions?: MissingQuestionInfo[];
  questionIds: string[];
  isOfficialKey?: boolean;
  isRecent?: boolean;
  constants: string[];
}

export interface QuestionOption {
  key: OptionKey;
  text: string;
  figure?: string;
}

export interface QuestionOccurrence {
  examId: string;
  term: string;
  qNumber: number;
}

export interface QuestionSolution {
  hintAr: string;
  rootFormula?: string;
  formula?: string;
  stepsAr: string[];
  finalAr: string;
}

export interface QuestionItem {
  id: string;
  examId: string;
  examType: ScopeId;
  term: string;
  qNumber: number;
  chapterId: string;
  skillId: string;
  section: string;
  isFinal: boolean;
  isRecent: boolean;
  stem: string;
  stemFigures: string[];
  options: QuestionOption[];
  correctOption: OptionKey;
  isOfficialKey?: boolean;
  constants: string[];
  repeatCount: number;
  occurrences: QuestionOccurrence[];
  solution?: QuestionSolution;
}

export interface PhysDataset {
  meta: {
    totalQuestions: number;
    totalExpectedQuestions?: number;
    totalMissingQuestions?: number;
    completeExamsCount?: number;
    totalExams: number;
    totalSkills: number;
    totalMid1Questions: number;
    totalMid2Questions: number;
    totalFinalQuestions: number;
    totalMid1Exams: number;
    totalMid2Exams: number;
    totalFinalExams: number;
    recentFinalCount: number;
    recentMid1Count: number;
    recentMid2Count: number;
    totalRepeats: number;
    totalFigures: number;
    chaptersCovered: number;
    archiveTotalPdfs: number;
    solvedQuestionsCount?: number;
    last5YearsTotal?: number;
    last5YearsSolved?: number;
    last10YearsTotal?: number;
    last10YearsSolved?: number;
  };
  constants?: ConstantItem[];
  scopes: ScopeConfig[];
  chapters: ChapterInfo[];
  skills: SkillInfo[];
  exams: ExamInfo[];
  questions: QuestionItem[];
}

export type MistakeReason = 'formula' | 'units' | 'sign' | 'reading';

export interface AnswerEntry {
  selected: OptionKey;
  correct: boolean;
  attempts: number;
  updatedAt: string;
  mistakeReason?: MistakeReason;
  nextReviewAt?: string;
  intervalDays?: number;
}

export interface ExamAttemptRecord {
  id: string;
  title: string;
  mode: 'past' | 'mock';
  total: number;
  correct: number;
  durationSec: number;
  completedAt: string;
}

export interface StudyPlanDay {
  dayIndex: number;
  date: string;
  isReviewDay: boolean;
  skillIds: string[];
  completedSkillIds: string[];
  targetQuestions: number;
}

export interface AutoStudyPlan {
  id: string;
  target: LearnerGoalTarget;
  dailyGoal: number;
  startDate: string;
  examDate: string;
  days: StudyPlanDay[];
  createdAt: string;
}

export interface CustomSkillList {
  id: string;
  name: string;
  skillIds: string[];
  completedSkillIds: string[];
}

export interface LessonTerm {
  symbol: string;
  ar: string;
  en: string;
  unit?: string;
}

export interface LessonMiniExample {
  problemAr: string;
  stepsAr: string[];
  answerAr: string;
}

export interface QuickCheckOption {
  key: string;
  text: string;
  figure?: string;
}

export interface QuickCheckItem {
  id: string;
  label: string;
  inCoordinatorSlides: boolean;
  stem: string;
  figure?: string;
  options: QuickCheckOption[];
  correctOption: string;
  explanationAr: string;
}

export type MiniLabId = 'kinematics' | 'projectile' | 'incline' | 'collision';

export interface ExamTrapItem {
  titleAr: string;
  detailAr: string;
}

export interface ChapterExamNight {
  examTraps: ExamTrapItem[];
  suggestedProblems: number[];
}

export interface StepExamStats {
  totalQuestions: number;
  allExamsCount: number;
  totalExams: number;
  allExamsRatePct: number;
  mid1Questions: number;
  mid2Questions: number;
  finalQuestions: number;
  distinctFinals: number;
  chapterFinals: number;
  totalFinals: number;
  finalProbabilityPct: number;
  recentFinalsCount: number;
  recentChapterFinals: number;
  skillFinalProbabilityPct: number;
}

export interface ChapterLessonExamStats {
  totalQuestions: number;
  allExamsCount: number;
  totalExams: number;
  allExamsRatePct: number;
  finalQuestions: number;
  distinctFinals: number;
  chapterFinals: number;
  finalProbabilityPct: number;
  avgFinalQuestions: number;
}

export interface LessonStep {
  id: string;
  order: number;
  section: string;
  skillId: string;
  titleAr: string;
  titleEn: string;
  pointsAr: string[];
  terms: LessonTerm[];
  formula?: string;
  figure?: string;
  miniLab?: MiniLabId;
  miniExample?: LessonMiniExample;
  quickChecks: QuickCheckItem[];
  linkedQuestionIds: string[];
  examStats?: StepExamStats;
}

export interface ChapterLesson {
  chapterId: string;
  titleAr: string;
  titleEn: string;
  sections: string;
  sourceSlides: string;
  steps: LessonStep[];
  examStats?: ChapterLessonExamStats;
}

export interface LessonsDataset {
  meta: {
    totalChapters: number;
    totalSteps: number;
    totalQuickChecks: number;
    coordinatorQuickChecks: number;
    totalExams?: number;
    totalFinals?: number;
  };
  chapters: ChapterLesson[];
  examNight?: Record<string, ChapterExamNight>;
}

export interface QuickCheckAnswerEntry {
  selected: string;
  correct: boolean;
  attempts: number;
  updatedAt: string;
}

export interface LessonProgressState {
  completedSteps: Record<string, boolean>;
  quickCheckAnswers: Record<string, QuickCheckAnswerEntry>;
  lastChapterId: string | null;
  lastStepByChapter: Record<string, number>;
}

export interface ProgressState {
  version: 1;
  theme: ThemeMode;
  answers: Record<string, AnswerEntry>;
  bookmarks: Record<string, boolean>;
  examHistory: ExamAttemptRecord[];
  lastQuestionId: string | null;
  dashboardTargetMode?: DashboardTargetMode;
  dashboardLastExamType?: ScopeId;
  dashboardLastCount?: number;
  recentFinalsCount?: number;
  profile?: LearnerProfile;
  foundationRead?: Record<string, boolean>;
  skillStatus?: Record<string, SkillStudyStatus>;
  skillNotes?: Record<string, string>;
  questionNotes?: Record<string, string>;
  dailyActivity?: Record<string, number>;
  suggestedProblemsDone?: Record<string, boolean>;
  lessonProgress?: LessonProgressState;
  studyPlan?: {
    autoPlan: AutoStudyPlan | null;
    customLists: CustomSkillList[];
  };
}

export interface PracticeFilterState {
  chapterId: string;
  skillId: string;
  examType: ScopeFilter;
  examId: string;
  recency: RecencyFilter;
  sortOrder: PracticeSortOrder;
  status: 'all' | 'unseen' | 'wrong' | 'bookmarked';
  repeatsOnly: boolean;
  blindMode: boolean;
  withSolutionOnly?: boolean;
  focusIds?: string[];
  openFoundation?: boolean;
}
