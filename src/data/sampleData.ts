import { Course, FixedBlock, DayOfWeek } from '../types';

export const RUET_DAYS_OF_WEEK: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const SAMPLE_RUET_COURSES: Course[] = [
  {
    id: 'course-cse1101',
    code: 'CSE1101',
    name: 'Structured Programming Language',
    creditHours: 3.0,
    ctItems: [
      { id: 'cse1101-ct1', ctNumber: 1, score: 15, maxScore: 20, status: 'published' },
      { id: 'cse1101-ct2', ctNumber: 2, score: 10, maxScore: 20, status: 'published' },
      { id: 'cse1101-ct3', ctNumber: 3, score: null, maxScore: 20, status: 'unpublished' },
      { id: 'cse1101-ct4', ctNumber: 4, score: null, maxScore: 20, status: 'unpublished' },
    ],
    attendancePercent: null, // default blank
    assignments: [
      {
        id: 'asg-cse1101-1',
        title: 'Pointers & Dynamic Memory Management Assignment',
        dueDate: '2026-08-18', // 4 days left
        maxMarks: 10,
        weight: 15,
      },
    ],
    examDate: '2026-09-02',
    color: '#0284c7', // Sky / blue
  },
  {
    id: 'course-math1113',
    code: 'MATH1113',
    name: 'Differential Calculus & Coordinate Geometry',
    creditHours: 3.0,
    ctItems: [
      { id: 'math1113-ct1', ctNumber: 1, score: 19, maxScore: 20, status: 'published' },
      { id: 'math1113-ct2', ctNumber: 2, score: 10, maxScore: 20, status: 'published' },
      { id: 'math1113-ct3', ctNumber: 3, score: null, maxScore: 20, status: 'upcoming', note: 'Upcoming CT3 next week' },
      { id: 'math1113-ct4', ctNumber: 4, score: null, maxScore: 20, status: 'upcoming' },
    ],
    attendancePercent: null, // default blank
    assignments: [
      {
        id: 'asg-math1113-1',
        title: 'Partial Differentiation & Tangent Problem Set',
        dueDate: '2026-08-22',
        maxMarks: 10,
        weight: 15,
      },
    ],
    examDate: '2026-08-28',
    color: '#7c3aed', // Purple
  },
  {
    id: 'course-eee1151',
    code: 'EEE1151',
    name: 'Basic Electrical Engineering',
    creditHours: 3.0,
    ctItems: [
      { id: 'eee1151-ct1', ctNumber: 1, score: 10, maxScore: 20, status: 'published' },
      { id: 'eee1151-ct2', ctNumber: 2, score: 20, maxScore: 20, status: 'published' },
      { id: 'eee1151-ct3', ctNumber: 3, score: null, maxScore: 20, status: 'unpublished' },
      { id: 'eee1151-ct4', ctNumber: 4, score: null, maxScore: 20, status: 'unpublished' },
    ],
    attendancePercent: null,
    assignments: [
      {
        id: 'asg-eee1151-1',
        title: 'AC Network Analysis & Thevenin Circuit Simulation',
        dueDate: '2026-08-20',
        maxMarks: 10,
        weight: 20,
      },
    ],
    examDate: '2026-09-08',
    color: '#0d9488', // Teal
  },
  {
    id: 'course-chem1113',
    code: 'CHEM1113',
    name: 'Engineering Chemistry',
    creditHours: 3.0,
    ctItems: [
      { id: 'chem1113-ct1', ctNumber: 1, score: 10, maxScore: 20, status: 'published' },
      { id: 'chem1113-ct2', ctNumber: 2, score: 14, maxScore: 20, status: 'published' },
      { id: 'chem1113-ct3', ctNumber: 3, score: null, maxScore: 20, status: 'unpublished' },
      { id: 'chem1113-ct4', ctNumber: 4, score: null, maxScore: 20, status: 'unpublished' },
    ],
    attendancePercent: null,
    assignments: [
      {
        id: 'asg-chem1113-1',
        title: 'Corrosion Kinetics & Polymer Lab Summary',
        dueDate: '2026-08-25',
        maxMarks: 10,
        weight: 10,
      },
    ],
    examDate: '2026-09-12',
    color: '#d97706', // Amber / warm gold
  },
  {
    id: 'course-hum1113',
    code: 'HUM1113',
    name: 'Functional English & Communication',
    creditHours: 2.0,
    ctItems: [
      { id: 'hum1113-ct1', ctNumber: 1, score: null, maxScore: 20, status: 'unpublished' },
      { id: 'hum1113-ct2', ctNumber: 2, score: 0, maxScore: 20, status: 'missed', note: 'Absent (0 score recorded)' },
      { id: 'hum1113-ct3', ctNumber: 3, score: null, maxScore: 20, status: 'unpublished' },
      { id: 'hum1113-ct4', ctNumber: 4, score: null, maxScore: 20, status: 'upcoming', note: 'Upcoming Makeup/Final CT' },
    ],
    attendancePercent: null,
    assignments: [
      {
        id: 'asg-hum1113-1',
        title: 'Technical Presentation & Formal Writing Draft',
        dueDate: '2026-08-17', // 3 days left
        maxMarks: 10,
        weight: 25,
      },
    ],
    examDate: '2026-08-26',
    color: '#e11d48', // Rose / Red alert
  },
];

/**
 * RUET Weekly Fixed Timetable:
 * - Class Days: Sunday, Monday, Tuesday, Wednesday, Saturday
 * - Non-Class Days: Thursday (Routine/Free study) and Friday (Weekly Holiday)
 * - Sleep & Meals apply every day (Sun-Sat)
 */
export const SAMPLE_RUET_FIXED_BLOCKS: FixedBlock[] = [
  // 1. Sleep Blocks across all 7 days (00:00 - 07:00 & 23:30 - 23:59)
  ...RUET_DAYS_OF_WEEK.flatMap((day) => [
    {
      id: `sleep-morn-${day}`,
      day,
      startTime: '00:00',
      endTime: '07:00',
      label: 'Sleep & Night Rest',
      type: 'sleep' as const,
    },
    {
      id: `sleep-night-${day}`,
      day,
      startTime: '23:30',
      endTime: '23:59',
      label: 'Night Wind Down & Sleep',
      type: 'sleep' as const,
    },
  ]),

  // 2. Meal Routine Blocks across all 7 days
  ...RUET_DAYS_OF_WEEK.flatMap((day) => [
    {
      id: `breakfast-${day}`,
      day,
      startTime: '07:00',
      endTime: '08:00',
      label: 'Breakfast & Morning Routine',
      type: 'meal' as const,
    },
    {
      id: `lunch-${day}`,
      day,
      startTime: '13:00',
      endTime: '14:00',
      label: 'Lunch & Hall Break',
      type: 'meal' as const,
    },
    {
      id: `dinner-${day}`,
      day,
      startTime: '20:30',
      endTime: '21:30',
      label: 'Dinner & Dining Hall',
      type: 'meal' as const,
    },
  ]),

  // 3. RUET Fixed University Classes (Sunday, Monday, Tuesday, Wednesday, Saturday)
  // Sunday Classes
  {
    id: 'class-sun-1',
    day: 'Sun',
    startTime: '08:00',
    endTime: '09:40',
    label: 'CSE1101: Structured Programming',
    courseCode: 'CSE1101',
    room: 'Room 302, CSE Bldg',
    type: 'class',
  },
  {
    id: 'class-sun-2',
    day: 'Sun',
    startTime: '10:00',
    endTime: '11:40',
    label: 'MATH1113: Calculus & Analytical Geometry',
    courseCode: 'MATH1113',
    room: 'Room 204, Academic Bldg',
    type: 'class',
  },
  {
    id: 'class-sun-3',
    day: 'Sun',
    startTime: '14:00',
    endTime: '17:00',
    label: 'CSE1102: Programming Lab Sessional',
    courseCode: 'CSE1101',
    room: 'Software Lab 2',
    type: 'class',
  },

  // Monday Classes
  {
    id: 'class-mon-1',
    day: 'Mon',
    startTime: '08:00',
    endTime: '09:40',
    label: 'EEE1151: Electrical Circuits I',
    courseCode: 'EEE1151',
    room: 'Room 401, EEE Bldg',
    type: 'class',
  },
  {
    id: 'class-mon-2',
    day: 'Mon',
    startTime: '10:00',
    endTime: '11:40',
    label: 'CHEM1113: Engineering Chemistry',
    courseCode: 'CHEM1113',
    room: 'Chemistry Gallery 1',
    type: 'class',
  },
  {
    id: 'class-mon-3',
    day: 'Mon',
    startTime: '14:00',
    endTime: '16:30',
    label: 'CHEM1114: Chemistry Lab Sessional',
    courseCode: 'CHEM1113',
    room: 'Main Chemistry Lab',
    type: 'class',
  },

  // Tuesday Classes
  {
    id: 'class-tue-1',
    day: 'Tue',
    startTime: '08:00',
    endTime: '09:40',
    label: 'MATH1113: Differential Calculus',
    courseCode: 'MATH1113',
    room: 'Room 204, Academic Bldg',
    type: 'class',
  },
  {
    id: 'class-tue-2',
    day: 'Tue',
    startTime: '10:00',
    endTime: '11:40',
    label: 'HUM1113: Functional English',
    courseCode: 'HUM1113',
    room: 'Language Lab 1',
    type: 'class',
  },
  {
    id: 'class-tue-3',
    day: 'Tue',
    startTime: '14:00',
    endTime: '16:30',
    label: 'EEE1152: Electrical Circuits Lab',
    courseCode: 'EEE1151',
    room: 'Circuits Lab, EEE Bldg',
    type: 'class',
  },

  // Wednesday Classes
  {
    id: 'class-wed-1',
    day: 'Wed',
    startTime: '08:00',
    endTime: '09:40',
    label: 'CSE1101: Structured Programming',
    courseCode: 'CSE1101',
    room: 'Room 302, CSE Bldg',
    type: 'class',
  },
  {
    id: 'class-wed-2',
    day: 'Wed',
    startTime: '10:00',
    endTime: '11:40',
    label: 'EEE1151: Basic Electrical Eng.',
    courseCode: 'EEE1151',
    room: 'Room 401, EEE Bldg',
    type: 'class',
  },
  {
    id: 'class-wed-3',
    day: 'Wed',
    startTime: '14:30',
    endTime: '16:00',
    label: 'HUM1113: Technical Report Writing',
    courseCode: 'HUM1113',
    room: 'Seminar Hall B',
    type: 'class',
  },

  // Thursday: Non-Class Day in RUET (Self-Study, Project Work, Library)
  // Friday: RUET Weekend / Academic Holiday (No classes)

  // Saturday Classes
  {
    id: 'class-sat-1',
    day: 'Sat',
    startTime: '08:00',
    endTime: '09:40',
    label: 'CHEM1113: Engineering Chemistry',
    courseCode: 'CHEM1113',
    room: 'Chemistry Gallery 1',
    type: 'class',
  },
  {
    id: 'class-sat-2',
    day: 'Sat',
    startTime: '10:00',
    endTime: '11:40',
    label: 'MATH1113: Geometry & Coordinate Calculus',
    courseCode: 'MATH1113',
    room: 'Room 204, Academic Bldg',
    type: 'class',
  },
];
