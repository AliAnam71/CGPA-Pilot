import React, { useState, useMemo } from 'react';
import { Assignment, ComputedCourseStats } from '../types';
import {
  AlertCircle,
  Calendar,
  Layers,
  TrendingUp,
  TrendingDown,
  Minus,
  FileText,
  PlusCircle,
  ShieldAlert,
  Info,
} from 'lucide-react';
import { AssignmentModal } from './AssignmentModal';

interface AcademicSummaryPanelProps {
  courseStats: ComputedCourseStats[];
  onUpdateAttendance: (courseId: string, percent: number | null) => void;
  onUpdateAssignments?: (courseId: string, assignments: Assignment[]) => void;
  selectedCourseFilter: string | null;
  onSelectCourseFilter: (code: string | null) => void;
}

export const AcademicSummaryPanel: React.FC<AcademicSummaryPanelProps> = ({
  courseStats,
  onUpdateAttendance,
  onUpdateAssignments,
  selectedCourseFilter,
  onSelectCourseFilter,
}) => {
  // State for assignment modal
  const [activeAssignmentCourse, setActiveAssignmentCourse] = useState<ComputedCourseStats | null>(null);

  // Sort courses strictly by Danger Score descending (highest danger on the far left)
  const sortedCourseStats = useMemo(() => {
    return [...courseStats].sort((a, b) => b.dangerScore - a.dangerScore);
  }, [courseStats]);

  return (
    <div className="bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs mb-5 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>Academic Standing & Danger Zone Priority</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 uppercase tracking-wider flex items-center gap-1">
              <ShieldAlert className="w-3 h-3 text-rose-600 dark:text-rose-400" />
              <span>Ranked by Danger Score</span>
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            Ranked left-to-right by Danger Tier. CT averages use best 3 scores (out of 20). Attendance maps to 10 marks.
          </p>
        </div>

        {/* Filter Indicator */}
        {selectedCourseFilter && (
          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="text-xs text-indigo-700 dark:text-indigo-300 font-semibold bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-md px-2.5 py-1 flex items-center gap-1.5">
              Filtered: {selectedCourseFilter}
              <button
                type="button"
                onClick={() => onSelectCourseFilter(null)}
                className="text-indigo-900 dark:text-indigo-200 hover:text-red-600 dark:hover:text-red-400 font-bold ml-1 cursor-pointer"
                title="Clear filter"
              >
                ×
              </button>
            </span>
          </div>
        )}
      </div>

      {/* 5 Course Cards Grid - Ordered by Danger Score Descending */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3.5 mt-3.5">
        {sortedCourseStats.map((stat, rankIdx) => {
          const isFiltered = selectedCourseFilter === stat.code;
          const nearestAssignment = stat.nearestAssignment || (stat.upcomingDeadlines.length > 0 ? {
            id: stat.upcomingDeadlines[0].id,
            title: stat.upcomingDeadlines[0].title,
            dueDate: stat.upcomingDeadlines[0].dueDate,
            maxMarks: stat.upcomingDeadlines[0].maxMarks || 10,
            daysLeft: stat.upcomingDeadlines[0].daysLeft,
          } : undefined);

          // Danger tier color styling
          let tierBadgeStyle = 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700';
          if (stat.dangerTier === 'Critical') {
            tierBadgeStyle = 'bg-rose-100/90 dark:bg-rose-950/80 text-rose-800 dark:text-rose-200 border-rose-300 dark:border-rose-800 font-black';
          } else if (stat.dangerTier === 'At Risk') {
            tierBadgeStyle = 'bg-amber-100/90 dark:bg-amber-950/80 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-800 font-bold';
          } else if (stat.dangerTier === 'Stable') {
            tierBadgeStyle = 'bg-blue-50 dark:bg-blue-950/70 text-blue-800 dark:text-blue-300 border-blue-200 dark:border-blue-800 font-semibold';
          } else {
            tierBadgeStyle = 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 font-semibold';
          }

          // Attendance marks display badge
          let attendanceMarksColor = 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
          if (stat.attendanceMarks !== null) {
            if (stat.attendanceMarks >= 9) attendanceMarksColor = 'text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-800';
            else if (stat.attendanceMarks >= 7) attendanceMarksColor = 'text-sky-800 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/70 border-sky-300 dark:border-sky-800';
            else if (stat.attendanceMarks >= 4) attendanceMarksColor = 'text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 border-amber-300 dark:border-amber-800';
            else attendanceMarksColor = 'text-rose-800 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/70 border-rose-300 dark:border-rose-800 font-bold';
          }

          return (
            <div
              key={stat.id}
              onClick={() => onSelectCourseFilter(isFiltered ? null : stat.code)}
              className={`rounded-lg border p-3.5 transition-all flex flex-col justify-between cursor-pointer relative ${
                isFiltered
                  ? 'bg-indigo-50/60 dark:bg-indigo-950/40 border-indigo-400 dark:border-indigo-600 ring-2 ring-indigo-200 dark:ring-indigo-800 shadow-xs'
                  : 'bg-slate-50/60 dark:bg-[#121620] border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-[#161b26] hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div>
                {/* Course Code, Rank & Danger Tier Badge */}
                <div className="flex items-start justify-between gap-1 mb-1.5">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] font-black text-slate-400 dark:text-slate-500 font-mono">
                      #{rankIdx + 1}
                    </span>
                    <span
                      className="text-[11px] font-black tracking-wider uppercase px-2 py-0.5 rounded"
                      style={{
                        backgroundColor: `${stat.color}15`,
                        color: stat.color,
                        border: `1px solid ${stat.color}40`,
                      }}
                    >
                      {stat.code}
                    </span>
                  </div>

                  <span
                    className={`text-[9px] px-1.5 py-0.5 rounded uppercase tracking-wider border ${tierBadgeStyle}`}
                    title={`Danger Score: ${stat.dangerScore}/100 (CT Deficit: ${stat.dangerBreakdown.ctDeficitPts}pts, Attendance: ${stat.dangerBreakdown.attendancePenaltyPts}pts, Deadlines: ${stat.dangerBreakdown.deadlinePts}pts)`}
                  >
                    {stat.dangerTier} ({stat.dangerScore})
                  </span>
                </div>

                <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight mb-2 line-clamp-1" title={stat.name}>
                  {stat.name}
                </h3>

                {/* CT Average & Badges with CT Trend Indicator */}
                <div className="bg-white dark:bg-[#161b26] rounded border border-slate-200 dark:border-slate-800 p-2 mb-2">
                  <div className="flex items-center justify-between text-[11px] mb-1.5">
                    <span className="font-bold text-slate-500 dark:text-slate-400 uppercase text-[10px]">CT Average:</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold font-mono text-slate-800 dark:text-slate-100 text-xs">
                        {stat.ctAverage !== null ? `${stat.ctAverage.toFixed(1)}/20` : 'No score'}
                      </span>
                      {stat.ctTrend && stat.ctTrend.direction !== 'none' && (
                        <span
                          className={`inline-flex items-center gap-0.5 text-[9px] font-extrabold px-1 py-0.2 rounded border ${
                            stat.ctTrend.direction === 'up'
                              ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                              : stat.ctTrend.direction === 'down'
                              ? 'bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                          }`}
                          title={stat.ctTrend.detail}
                        >
                          {stat.ctTrend.direction === 'up' && <TrendingUp className="w-2.5 h-2.5 shrink-0" />}
                          {stat.ctTrend.direction === 'down' && <TrendingDown className="w-2.5 h-2.5 shrink-0" />}
                          {stat.ctTrend.direction === 'same' && <Minus className="w-2.5 h-2.5 shrink-0" />}
                          <span>{stat.ctTrend.label}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 4 CT Pills */}
                  <div className="grid grid-cols-4 gap-1">
                    {stat.ctItems.map((ct) => {
                      let badgeStyle = 'bg-slate-50 dark:bg-slate-800 text-slate-400 dark:text-slate-500 border-slate-200 dark:border-slate-700';
                      let scoreLabel = '-';
                      let tooltip = `CT ${ct.ctNumber}: Unpublished`;

                      if (ct.status === 'missed' || (ct.score === 0 && ct.status !== 'unpublished')) {
                        badgeStyle = 'bg-red-50 dark:bg-red-950/70 text-red-700 dark:text-red-300 border-red-300 dark:border-red-800 font-bold';
                        scoreLabel = '0 (Abs)';
                        tooltip = `CT ${ct.ctNumber}: Missed / Absent (0/20)`;
                      } else if (ct.status === 'published' && ct.score !== null) {
                        badgeStyle = 'bg-slate-100 dark:bg-slate-700/70 text-slate-800 dark:text-slate-100 border-slate-300 dark:border-slate-600 font-bold';
                        scoreLabel = ct.score.toString();
                        tooltip = `CT ${ct.ctNumber}: ${ct.score}/20 (Published)`;
                      } else if (ct.status === 'upcoming') {
                        badgeStyle = 'bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 font-medium';
                        scoreLabel = 'Up';
                        tooltip = `CT ${ct.ctNumber}: Upcoming`;
                      }

                      return (
                        <div
                          key={ct.id}
                          className={`rounded border text-center py-0.5 text-[9px] ${badgeStyle}`}
                          title={tooltip}
                        >
                          <div className="text-[8px] text-slate-400 dark:text-slate-500 leading-none">CT{ct.ctNumber}</div>
                          <div className="font-mono">{scoreLabel}</div>
                        </div>
                      );
                    })}
                  </div>

                  {stat.hasMissedCT && (
                    <div className="mt-1.5 text-[9px] font-bold text-red-600 dark:text-red-400 uppercase flex items-center gap-1">
                      <AlertCircle className="w-2.5 h-2.5 shrink-0" />
                      <span>CT2 Missed (0 score)</span>
                    </div>
                  )}
                </div>

                {/* Attendance-to-Marks Conversion Row (10 marks scale) */}
                <div className="bg-white dark:bg-[#161b26] rounded border border-slate-200 dark:border-slate-800 p-2 mb-2 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Attendance:</span>
                    <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="e.g. 85"
                        value={stat.attendancePercent !== null ? stat.attendancePercent : ''}
                        onChange={(e) => {
                          const val = e.target.value === '' ? null : Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                          onUpdateAttendance(stat.id, val);
                        }}
                        className={`w-12 text-center text-xs font-mono font-bold border rounded px-1 py-0.5 focus:outline-none focus:border-indigo-500 ${
                          stat.attendanceWarning
                            ? 'border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                            : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100'
                        }`}
                      />
                      <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">%</span>
                    </div>
                  </div>

                  {/* Computed Marks Display */}
                  <div className="flex items-center justify-between text-[10px] pt-1 border-t border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400 font-medium">Marks out of 10:</span>
                    <span
                      className={`font-mono font-extrabold px-1.5 py-0.2 rounded border ${attendanceMarksColor}`}
                      title="RUET Attendance Scale: >=90%=10, 85-89%=9, 80-84%=8, 75-79%=7, 70-74%=6, 65-69%=5, 60-64%=4, 55-59%=3, 50-54%=2, <50%=0"
                    >
                      {stat.attendancePercent !== null
                        ? `${stat.attendancePercent}% → ${stat.attendanceMarks}/10`
                        : 'Not set (e.g. 8/10)'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Assignment Tracking & Footer */}
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800 text-[10px] space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-600 dark:text-slate-300 uppercase text-[9px] flex items-center gap-1">
                    <FileText className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                    <span>Assignments ({(stat.assignments || []).length}):</span>
                  </span>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveAssignmentCourse(stat);
                    }}
                    className="inline-flex items-center gap-0.5 text-[9px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-900 dark:hover:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/70 hover:bg-indigo-100 dark:hover:bg-indigo-900/80 border border-indigo-200 dark:border-indigo-800 rounded px-1.5 py-0.5 transition-colors cursor-pointer"
                  >
                    <PlusCircle className="w-2.5 h-2.5" />
                    <span>Manage</span>
                  </button>
                </div>

                {nearestAssignment ? (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveAssignmentCourse(stat);
                    }}
                    className="flex items-center justify-between text-slate-700 dark:text-slate-200 font-medium bg-white dark:bg-[#161b26] rounded border border-slate-200 dark:border-slate-800 p-1.5 hover:border-slate-300 dark:hover:border-slate-700"
                    title={`${nearestAssignment.title} (${nearestAssignment.maxMarks || 10} marks)`}
                  >
                    <span className="truncate max-w-[105px]">
                      {nearestAssignment.title}
                    </span>
                    <span
                      className={`font-bold font-mono px-1 rounded shrink-0 ${
                        nearestAssignment.daysLeft <= 4
                          ? 'bg-amber-100 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {nearestAssignment.daysLeft}d ({nearestAssignment.maxMarks || 10}m)
                    </span>
                  </div>
                ) : (
                  <div className="text-slate-400 dark:text-slate-500 italic text-[9px]">No assignments added yet</div>
                )}

                {stat.examDate && (
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 pt-0.5">
                    <span>📅 Final Exam</span>
                    <span className="font-mono text-slate-700 dark:text-slate-200">{stat.daysUntilExam}d left</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Assignment Modal */}
      <AssignmentModal
        isOpen={Boolean(activeAssignmentCourse)}
        course={activeAssignmentCourse}
        onClose={() => setActiveAssignmentCourse(null)}
        onSaveAssignments={(courseId, assignments) => {
          if (onUpdateAssignments) {
            onUpdateAssignments(courseId, assignments);
          }
        }}
      />
    </div>
  );
};

