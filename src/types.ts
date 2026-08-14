export type DayOfWeek = 'Sun' | 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

export type CTStatus = 'published' | 'unpublished' | 'upcoming' | 'missed';

export interface CTScoreItem {
  id: string;
  ctNumber: number; // 1, 2, 3, 4
  score: number | null; // e.g. 15, 0, or null
  maxScore: number; // default 20
  status: CTStatus;
  note?: string; // e.g. 'Student was absent'
}

export interface Assignment {
  id: string;
  title: string;
  dueDate: string; // YYYY-MM-DD
  maxMarks: number; // default 10 (10 marks based)
  obtainedMarks?: number | null;
  weight?: number; // legacy compatibility
}

export interface Course {
  id: string;
  code: string; // e.g. "CSE1101"
  name: string; // e.g. "Structured Programming"
  creditHours: number;
  ctItems: CTScoreItem[];
  attendancePercent: number | null; // editable % (null = not filled yet)
  assignments: Assignment[];
  examDate?: string; // YYYY-MM-DD
  color: string;
}

export interface UpcomingDeadline {
  id: string;
  courseCode: string;
  title: string;
  dueDate: string;
  maxMarks?: number;
  weight: number;
  daysLeft: number;
}

export type DangerTier = 'Critical' | 'At Risk' | 'Stable' | 'Comfortable';

export interface ComputedCourseStats {
  id: string;
  code: string;
  name: string;
  color: string;
  ctItems: CTScoreItem[];
  publishedCTs: CTScoreItem[];
  ctAverage: number | null; // out of 20, best up to 3 published scores
  ctBestScores: number[];
  ctTrend?: {
    direction: 'up' | 'down' | 'same' | 'single' | 'none';
    diff: number;
    label: string;
    detail: string;
  };
  hasMissedCT: boolean; // e.g. HUM1113 CT2 = 0 absence
  attendancePercent: number | null; // raw % (0-100)
  attendanceMarks: number | null;   // computed marks out of 10
  attendanceWarning: boolean;      // < 75% when filled
  dangerScore: number;             // 0 - 100 overall computed danger score
  dangerTier: DangerTier;          // 'Critical' | 'At Risk' | 'Stable' | 'Comfortable'
  urgencyScore: number;            // matches dangerScore for backwards compatibility
  urgencyLevel: 'critical' | 'high' | 'medium' | 'low';
  assignments: Assignment[];
  upcomingDeadlines: UpcomingDeadline[];
  nearestAssignment?: Assignment & { daysLeft: number };
  examDate?: string;
  daysUntilExam?: number;
  primaryFocusReason: string;
  dangerBreakdown: {
    ctDeficitPts: number;
    attendancePenaltyPts: number;
    deadlinePts: number;
  };
}

export type FixedBlockType = 'class' | 'sleep' | 'meal' | 'routine';

export interface FixedBlock {
  id: string;
  day: DayOfWeek;
  startTime: string; // "HH:MM" in 24h
  endTime: string;   // "HH:MM" in 24h
  label: string;
  type: FixedBlockType;
  courseCode?: string;
  room?: string;
  isCancelled?: boolean;
}

export interface FreeTimeBlock {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

export interface AISuggestedBlock {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  courseOrTask: string;
  courseCode?: string;
  reason: string;
  priority?: 'critical' | 'high' | 'medium' | 'low';
  replacesCancelledClass?: {
    blockId: string;
    courseCode?: string;
    label: string;
  };
}

export interface ScheduleBlockItem {
  id: string;
  day: DayOfWeek;
  startTime: string;
  endTime: string;
  label: string;
  subLabel?: string;
  type: FixedBlockType | 'ai-study';
  isAISuggested: boolean;
  courseCode?: string;
  reason?: string;
  isCancelled?: boolean;
  room?: string;
  replacesCancelledClass?: {
    blockId: string;
    courseCode?: string;
    label: string;
  };
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  scheduleUpdated?: boolean;
}

