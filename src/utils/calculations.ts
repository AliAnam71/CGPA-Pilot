import { Course, ComputedCourseStats, FixedBlock, FreeTimeBlock, DayOfWeek, UpcomingDeadline, CTScoreItem } from '../types';
import { RUET_DAYS_OF_WEEK } from '../data/sampleData';

export const DAYS_OF_WEEK: DayOfWeek[] = RUET_DAYS_OF_WEEK;

export const GRID_START_HOUR = 6; // 6:00 AM
export const GRID_END_HOUR = 24;  // 12:00 AM (midnight)
export const TOTAL_GRID_HOURS = GRID_END_HOUR - GRID_START_HOUR; // 18 hours
export const HOUR_HEIGHT_PX = 56; // 56px per hour
export const TOTAL_GRID_HEIGHT_PX = TOTAL_GRID_HOURS * HOUR_HEIGHT_PX; // 1008px

// Convert "HH:MM" to total minutes from midnight
export function timeToMinutes(timeStr: string): number {
  if (!timeStr) return 0;
  const [hours, minutes] = timeStr.split(':').map(Number);
  return (hours || 0) * 60 + (minutes || 0);
}

// Convert minutes from midnight to "HH:MM"
export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60) % 24;
  const m = mins % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
}

// Format 24h "HH:MM" to "h:mm A" for clean display
export function formatTimeDisplay(timeStr: string): string {
  if (!timeStr) return '';
  const mins = timeToMinutes(timeStr);
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${m.toString().padStart(2, '0')} ${period}`;
}

// Calculate days remaining from reference date
export function getDaysLeft(dateStr?: string): number {
  if (!dateStr) return 999;
  const today = new Date('2026-08-14T00:00:00');
  const target = new Date(`${dateStr}T00:00:00`);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Attendance % to Marks conversion (10 marks total scale as per RUET examination guidelines):
 * 90-100% = 10, 85-89% = 9, 80-84% = 8, 75-79% = 7, 70-74% = 6,
 * 65-69% = 5, 60-64% = 4, 55-59% = 3, 50-54% = 2, below 50% = 0.
 */
export function attendancePercentToMarks(percent: number | null): number | null {
  if (percent === null || percent === undefined || isNaN(percent)) return null;
  const p = Math.round(percent);
  if (p >= 90) return 10;
  if (p >= 85) return 9;
  if (p >= 80) return 8;
  if (p >= 75) return 7;
  if (p >= 70) return 6;
  if (p >= 65) return 5;
  if (p >= 60) return 4;
  if (p >= 55) return 3;
  if (p >= 50) return 2;
  return 0;
}

/**
 * Compute pure JavaScript statistics for each course.
 * Correctly computes CT average from published scores ONLY (best up to 3).
 * Distinctly tracks missed tests (score = 0).
 * Calculates overall Danger Score (0 - 100) & Danger Tier (Critical, At Risk, Stable, Comfortable).
 */
export function computeCourseStats(courses: Course[]): ComputedCourseStats[] {
  return courses.map((course) => {
    // 1. Filter CT scores: only published scores or missed exam scores (score is a real number, not null)
    const publishedCTs: CTScoreItem[] = (course.ctItems || []).filter(
      (ct) => ct.score !== null && typeof ct.score === 'number' && !isNaN(ct.score)
    );

    let ctAverage: number | null = null;
    let ctBestScores: number[] = [];

    if (publishedCTs.length > 0) {
      const scores = publishedCTs.map((ct) => ct.score as number).sort((a, b) => b - a);
      // Best up to 3
      ctBestScores = scores.slice(0, 3);
      const sum = ctBestScores.reduce((acc, val) => acc + val, 0);
      ctAverage = sum / ctBestScores.length;
    }

    const hasMissedCT = (course.ctItems || []).some(
      (ct) => ct.status === 'missed' || (ct.score === 0 && ct.status !== 'unpublished')
    );

    // 2. CT Score Trend calculation (comparing most recent published/scored CT to the one before it)
    const scoredCTs = (course.ctItems || [])
      .filter((ct) => ct.score !== null && typeof ct.score === 'number')
      .sort((a, b) => a.ctNumber - b.ctNumber);

    let ctTrend: ComputedCourseStats['ctTrend'] = {
      direction: 'none',
      diff: 0,
      label: 'No score',
      detail: 'No CT scores recorded',
    };

    if (scoredCTs.length >= 2) {
      const latest = scoredCTs[scoredCTs.length - 1];
      const prev = scoredCTs[scoredCTs.length - 2];
      const diff = (latest.score ?? 0) - (prev.score ?? 0);
      if (diff > 0) {
        ctTrend = {
          direction: 'up',
          diff,
          label: `+${diff} pts`,
          detail: `CT${latest.ctNumber} (${latest.score}/20) vs CT${prev.ctNumber} (${prev.score}/20): +${diff} pts improvement`,
        };
      } else if (diff < 0) {
        ctTrend = {
          direction: 'down',
          diff: Math.abs(diff),
          label: `${diff} pts`,
          detail: `CT${latest.ctNumber} (${latest.score}/20) vs CT${prev.ctNumber} (${prev.score}/20): ${Math.abs(diff)} pts decline`,
        };
      } else {
        ctTrend = {
          direction: 'same',
          diff: 0,
          label: '0 pts (steady)',
          detail: `CT${latest.ctNumber} (${latest.score}/20) steady with CT${prev.ctNumber}`,
        };
      }
    } else if (scoredCTs.length === 1) {
      const single = scoredCTs[0];
      ctTrend = {
        direction: 'single',
        diff: 0,
        label: `${single.score}/20`,
        detail: `CT${single.ctNumber}: ${single.score}/20 (First CT score)`,
      };
    }

    // 3. Attendance % & Computed Marks (out of 10)
    const attendancePercent = course.attendancePercent;
    const attendanceMarks = attendancePercentToMarks(attendancePercent);
    const attendanceWarning = attendancePercent !== null && attendancePercent < 75;

    // 4. Assignments & Upcoming Deadlines
    const rawAssignments = course.assignments || [];
    const upcomingDeadlines: UpcomingDeadline[] = rawAssignments
      .map((a) => ({
        id: a.id,
        courseCode: course.code,
        title: a.title,
        dueDate: a.dueDate,
        maxMarks: a.maxMarks || 10,
        weight: a.weight || 15,
        daysLeft: getDaysLeft(a.dueDate),
      }))
      .filter((a) => a.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft);

    const assignmentsWithDays = rawAssignments.map((a) => ({
      ...a,
      maxMarks: a.maxMarks || 10,
      daysLeft: getDaysLeft(a.dueDate),
    }));

    const nearestAssignment = assignmentsWithDays
      .filter((a) => a.daysLeft >= 0)
      .sort((a, b) => a.daysLeft - b.daysLeft)[0];

    const daysUntilExam = course.examDate ? getDaysLeft(course.examDate) : undefined;

    // 5. CORE DANGER SCORE FORMULATION (0 - 100)
    // ----------------------------------------------------
    // Component A: Academic Standing & CT Deficit (up to 45 pts)
    let ctDeficitPts = 0;
    if (hasMissedCT) {
      ctDeficitPts += 22; // Immediate heavy deficit for missed CT2 (0/20)
    }
    if (ctAverage !== null) {
      if (ctAverage < 10) ctDeficitPts += 35;
      else if (ctAverage < 14) ctDeficitPts += 24;
      else if (ctAverage < 16) ctDeficitPts += 15;
      else if (ctAverage < 18) ctDeficitPts += 5;
      else ctDeficitPts += 0; // Solid A range (>=18/20)
    } else {
      ctDeficitPts += 12; // Baseline uncertainty when unpublished
    }
    ctDeficitPts = Math.min(45, ctDeficitPts);

    // Component B: Attendance Marks Penalty (up to 30 pts)
    // Scale: 90-100% = 10, 85-89% = 9, 80-84% = 8, 75-79% = 7, 70-74% = 6, 65-69% = 5, 60-64% = 4, 55-59% = 3, 50-54% = 2, <50% = 0.
    let attendancePenaltyPts = 0;
    if (attendanceMarks !== null) {
      if (attendanceMarks === 0) attendancePenaltyPts = 30;       // < 50% Dis-collegiate (Exam bar)
      else if (attendanceMarks <= 3) attendancePenaltyPts = 24;  // 50-59% Non-collegiate heavy risk
      else if (attendanceMarks <= 6) attendancePenaltyPts = 16;  // 60-74% Non-collegiate warning (<75%)
      else if (attendanceMarks <= 8) attendancePenaltyPts = 6;   // 75-84% Good standing with minor loss
      else attendancePenaltyPts = 0;                             // 9-10 marks (>=85%) Safe
    } else {
      attendancePenaltyPts = 5; // Unspecified default
    }

    // Component C: Deadline & Exam Proximity Multiplier (up to 30 pts)
    let minDaysLeft = 999;
    if (nearestAssignment && nearestAssignment.daysLeft >= 0) {
      minDaysLeft = Math.min(minDaysLeft, nearestAssignment.daysLeft);
    }
    if (daysUntilExam !== undefined && daysUntilExam >= 0) {
      minDaysLeft = Math.min(minDaysLeft, daysUntilExam);
    }
    // Also check upcoming CTs in next 7 days
    const hasUpcomingCT = (course.ctItems || []).some((ct) => ct.status === 'upcoming');
    if (hasUpcomingCT) {
      minDaysLeft = Math.min(minDaysLeft, 6);
    }

    let deadlinePts = 0;
    if (minDaysLeft <= 2) deadlinePts = 30;
    else if (minDaysLeft <= 4) deadlinePts = 22;
    else if (minDaysLeft <= 7) deadlinePts = 15;
    else if (minDaysLeft <= 14) deadlinePts = 8;
    else deadlinePts = 0;

    const rawDanger = ctDeficitPts + attendancePenaltyPts + deadlinePts;
    const dangerScore = Math.min(100, Math.max(0, Math.round(rawDanger)));

    // Danger Tier Classification
    let dangerTier: 'Critical' | 'At Risk' | 'Stable' | 'Comfortable' = 'Comfortable';
    if (dangerScore >= 70) dangerTier = 'Critical';
    else if (dangerScore >= 45) dangerTier = 'At Risk';
    else if (dangerScore >= 25) dangerTier = 'Stable';
    else dangerTier = 'Comfortable';

    const urgencyLevel: 'critical' | 'high' | 'medium' | 'low' =
      dangerTier === 'Critical' ? 'critical' : dangerTier === 'At Risk' ? 'high' : dangerTier === 'Stable' ? 'medium' : 'low';

    // Primary reason for display
    let primaryFocusReason = 'Routine concept consolidation';
    if (hasMissedCT) {
      primaryFocusReason = 'Missed CT2 (0/20) — Critical score recovery & makeup prep';
    } else if (nearestAssignment && nearestAssignment.daysLeft <= 4) {
      primaryFocusReason = `${nearestAssignment.title} (${nearestAssignment.maxMarks || 10}m, due in ${nearestAssignment.daysLeft}d)`;
    } else if (ctAverage !== null && ctAverage < 13) {
      primaryFocusReason = `CT average is low (${ctAverage.toFixed(1)}/20) — Intensive practice`;
    } else if (daysUntilExam !== undefined && daysUntilExam <= 14) {
      primaryFocusReason = `Final exam in ${daysUntilExam} days — Past year problem solving`;
    }

    return {
      id: course.id,
      code: course.code,
      name: course.name,
      color: course.color,
      ctItems: course.ctItems,
      publishedCTs,
      ctAverage,
      ctBestScores,
      ctTrend,
      hasMissedCT,
      attendancePercent,
      attendanceMarks,
      attendanceWarning,
      dangerScore,
      dangerTier,
      urgencyScore: dangerScore, // backwards compat
      urgencyLevel,
      assignments: rawAssignments,
      upcomingDeadlines,
      nearestAssignment,
      examDate: course.examDate,
      daysUntilExam,
      primaryFocusReason,
      dangerBreakdown: {
        ctDeficitPts,
        attendancePenaltyPts,
        deadlinePts,
      },
    };
  });
}

/**
 * Calculate available free time blocks per day for the RUET academic week.
 * Skips cancelled fixed blocks so freed class slots become available free blocks.
 * Differentiates Thursday (intensive study day) from Friday (RUET holiday / lighter).
 */
export function calculateFreeTimeBlocks(fixedBlocks: FixedBlock[]): FreeTimeBlock[] {
  const freeBlocks: FreeTimeBlock[] = [];
  const DAY_START = 7 * 60; // 07:00 AM
  const DAY_END = 23 * 60 + 30; // 23:30 (11:30 PM)

  for (const day of RUET_DAYS_OF_WEEK) {
    // Only consider non-cancelled blocks for this day
    const dayBlocks = fixedBlocks
      .filter((b) => b.day === day && !b.isCancelled)
      .map((b) => ({
        start: timeToMinutes(b.startTime),
        end: timeToMinutes(b.endTime),
      }))
      .filter((b) => b.end > DAY_START && b.start < DAY_END)
      .sort((a, b) => a.start - b.start);

    // Merge overlapping intervals if any
    const mergedBlocks: Array<{ start: number; end: number }> = [];
    for (const block of dayBlocks) {
      const clampedStart = Math.max(DAY_START, block.start);
      const clampedEnd = Math.min(DAY_END, block.end);
      if (clampedStart >= clampedEnd) continue;

      if (mergedBlocks.length === 0) {
        mergedBlocks.push({ start: clampedStart, end: clampedEnd });
      } else {
        const last = mergedBlocks[mergedBlocks.length - 1];
        if (clampedStart <= last.end) {
          last.end = Math.max(last.end, clampedEnd);
        } else {
          mergedBlocks.push({ start: clampedStart, end: clampedEnd });
        }
      }
    }

    // Find gaps between merged busy blocks
    let currentPointer = DAY_START;

    for (const busy of mergedBlocks) {
      if (busy.start > currentPointer) {
        const gapDuration = busy.start - currentPointer;
        if (gapDuration >= 30) {
          // Slice free gaps into 60-120 min study blocks
          let cursor = currentPointer;
          while (cursor < busy.start) {
            const remaining = busy.start - cursor;
            let blockLen = 90;
            if (remaining <= 75) blockLen = remaining;
            else if (remaining <= 120) blockLen = remaining;
            else blockLen = 90;

            const nextCursor = Math.min(busy.start, cursor + blockLen);
            if (nextCursor - cursor >= 30) {
              // On Friday holiday, limit to light morning review (10:00-11:30 or first slot) to keep afternoon/evening restful
              if (day === 'Fri') {
                if (cursor >= 9 * 60 + 30 && cursor < 12 * 60) {
                  freeBlocks.push({
                    id: `free-${day}-${cursor}`,
                    day,
                    startTime: minutesToTime(cursor),
                    endTime: minutesToTime(nextCursor),
                    durationMinutes: nextCursor - cursor,
                  });
                }
              } else {
                // Thursday (Non-class day) & other days: utilize all available daytime & evening free slots
                freeBlocks.push({
                  id: `free-${day}-${cursor}`,
                  day,
                  startTime: minutesToTime(cursor),
                  endTime: minutesToTime(nextCursor),
                  durationMinutes: nextCursor - cursor,
                });
              }
            }
            cursor = nextCursor;
          }
        }
      }
      currentPointer = Math.max(currentPointer, busy.end);
    }

    // Gap after the last busy block up to DAY_END
    if (currentPointer < DAY_END) {
      const gapDuration = DAY_END - currentPointer;
      if (gapDuration >= 30) {
        let cursor = currentPointer;
        while (cursor < DAY_END) {
          const remaining = DAY_END - cursor;
          let blockLen = 90;
          if (remaining <= 75) blockLen = remaining;
          else if (remaining <= 120) blockLen = remaining;
          else blockLen = 90;

          const nextCursor = Math.min(DAY_END, cursor + blockLen);
          if (nextCursor - cursor >= 30) {
            // Keep Friday evening free for rest / holiday
            if (day !== 'Fri') {
              freeBlocks.push({
                id: `free-${day}-${cursor}`,
                day,
                startTime: minutesToTime(cursor),
                endTime: minutesToTime(nextCursor),
                durationMinutes: nextCursor - cursor,
              });
            }
          }
          cursor = nextCursor;
        }
      }
    }
  }

  return freeBlocks;
}

/**
 * Deterministic client fallback schedule generator.
 * Used when Gemini API is offline, cold-booting, or rate-limited.
 * Allocates study blocks proportionally to Danger Scores:
 * - Critical & At Risk courses receive the vast majority of study slots.
 * - Comfortable courses receive minimal/no proactive blocks (only light maintenance).
 * - Enforces subject rotation (cap at 2 hours max per course before switching).
 * - Distinguishes Thursday (high intensity) from Friday (light/rest).
 */
export function generateClientFallbackSchedule(
  stats: ComputedCourseStats[],
  freeBlocks: FreeTimeBlock[]
): Array<{ day: DayOfWeek; startTime: string; endTime: string; courseOrTask: string; reason: string }> {
  if (!stats.length || !freeBlocks.length) return [];

  // Sort courses strictly by danger score descending
  const sortedCourses = [...stats].sort((a, b) => b.dangerScore - a.dangerScore);
  const suggestions: Array<{ day: DayOfWeek; startTime: string; endTime: string; courseOrTask: string; reason: string }> = [];

  // Categorize courses by Danger Tier
  const criticalCourses = sortedCourses.filter((c) => c.dangerScore >= 70);
  const atRiskCourses = sortedCourses.filter((c) => c.dangerScore >= 45 && c.dangerScore < 70);
  const stableCourses = sortedCourses.filter((c) => c.dangerScore >= 25 && c.dangerScore < 45);
  const comfortableCourses = sortedCourses.filter((c) => c.dangerScore < 25);

  // Build a danger-weighted priority sequence
  // Critical courses: weight 5, At Risk: weight 3, Stable: weight 1, Comfortable: weight 0.5
  const weightedPool: ComputedCourseStats[] = [];
  criticalCourses.forEach((c) => {
    for (let w = 0; w < 5; w++) weightedPool.push(c);
  });
  atRiskCourses.forEach((c) => {
    for (let w = 0; w < 3; w++) weightedPool.push(c);
  });
  stableCourses.forEach((c) => {
    for (let w = 0; w < 1; w++) weightedPool.push(c);
  });
  if (comfortableCourses.length > 0) {
    // Add comfortable courses once at the tail for occasional light recap
    comfortableCourses.forEach((c) => weightedPool.push(c));
  }

  // Fallback to sortedCourses if pool is empty
  const pool = weightedPool.length > 0 ? weightedPool : sortedCourses;

  let lastCourseCode = '';
  let consecutiveSameCount = 0;
  let poolIndex = 0;

  for (let i = 0; i < freeBlocks.length; i++) {
    const block = freeBlocks[i];

    // Select candidate from weighted pool
    let candidate = pool[poolIndex % pool.length];

    // Rotate if same course is scheduled consecutively to avoid burnout (> 2 hours)
    if (candidate.code === lastCourseCode) {
      consecutiveSameCount++;
      if (consecutiveSameCount >= 2) {
        // Pick next course in pool with a different code
        for (let step = 1; step < pool.length; step++) {
          const nextCandidate = pool[(poolIndex + step) % pool.length];
          if (nextCandidate.code !== lastCourseCode) {
            candidate = nextCandidate;
            poolIndex = (poolIndex + step) % pool.length;
            consecutiveSameCount = 1;
            break;
          }
        }
      }
    } else {
      consecutiveSameCount = 1;
    }

    lastCourseCode = candidate.code;
    poolIndex++;

    const course = candidate;

    let reason = 'Key concept review & problem solving';
    if (block.day === 'Fri') {
      reason = `Light holiday review & weekly summary for ${course.code}`;
    } else if (block.day === 'Thu') {
      if (course.hasMissedCT) {
        reason = `Non-class day intensive: Missed CT2 recovery & problem sets for ${course.code}`;
      } else if (course.nearestAssignment && course.nearestAssignment.daysLeft <= 4) {
        reason = `Non-class day sprint: ${course.nearestAssignment.title}`;
      } else if (course.dangerTier === 'Critical' || course.dangerTier === 'At Risk') {
        reason = `Non-class day deep focus: ${course.name} past questions & theory`;
      } else {
        reason = `Concept consolidation & lecture review for ${course.code}`;
      }
    } else if (course.hasMissedCT) {
      reason = `Danger Priority: Missed CT2 (0/20) recovery & makeup prep for ${course.code}`;
    } else if (course.nearestAssignment && course.nearestAssignment.daysLeft <= 4) {
      reason = `Imminent Assignment: ${course.nearestAssignment.title} (${course.nearestAssignment.maxMarks || 10}m)`;
    } else if (course.ctAverage !== null && course.ctAverage < 13) {
      reason = `CT Score Boost: Target weak topics in ${course.code} (${course.ctAverage.toFixed(1)}/20)`;
    } else if (course.attendanceMarks !== null && course.attendanceMarks < 7) {
      reason = `Attendance Deficit Catch-up: Study notes & lecture catch-up for ${course.code}`;
    } else if (course.daysUntilExam !== undefined && course.daysUntilExam <= 14) {
      reason = `Final exam revision for ${course.code} in ${course.daysUntilExam}d`;
    } else {
      reason = `Focused practice problem sets for ${course.code}`;
    }

    suggestions.push({
      day: block.day,
      startTime: block.startTime,
      endTime: block.endTime,
      courseOrTask: `${course.code}: ${course.name}`,
      reason,
    });
  }

  return suggestions;
}

/**
 * Calculates CSS top and height in pixels for the Google Calendar time grid.
 * Grid runs from 6:00 AM (360 min) to 12:00 AM (1440 min) with scale HOUR_HEIGHT_PX.
 */
export function calculateBlockPosition(startTime: string, endTime: string, hourHeight: number = HOUR_HEIGHT_PX) {
  const startMin = Math.max(GRID_START_HOUR * 60, timeToMinutes(startTime));
  const endMin = Math.min(GRID_END_HOUR * 60, timeToMinutes(endTime));
  const duration = Math.max(15, endMin - startMin);

  const top = ((startMin - GRID_START_HOUR * 60) / 60) * hourHeight;
  const height = (duration / 60) * hourHeight;

  return {
    top: Math.round(top * 10) / 10,
    height: Math.round(height * 10) / 10,
  };
}
