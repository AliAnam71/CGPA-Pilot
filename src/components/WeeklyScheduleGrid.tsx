import React, { useState } from 'react';
import { ScheduleBlockItem, DayOfWeek, FixedBlock, AISuggestedBlock } from '../types';
import {
  DAYS_OF_WEEK,
  GRID_START_HOUR,
  GRID_END_HOUR,
  TOTAL_GRID_HOURS,
  HOUR_HEIGHT_PX,
  TOTAL_GRID_HEIGHT_PX,
  calculateBlockPosition,
  formatTimeDisplay,
  timeToMinutes,
} from '../utils/calculations';
import {
  Sparkles,
  BookOpen,
  Coffee,
  Moon,
  X,
  RotateCcw,
  Clock,
  Filter,
  CheckCircle2,
  CalendarDays,
  Loader2,
} from 'lucide-react';

interface WeeklyScheduleGridProps {
  fixedBlocks: FixedBlock[];
  aiSuggestions: AISuggestedBlock[];
  isGenerating: boolean;
  isRePlanning: boolean;
  selectedCourseFilter: string | null;
  onCancelClass: (blockId: string) => void;
  onRestoreClass: (blockId: string) => void;
  onTriggerReplan: () => void;
  aiSource: 'gemini' | 'heuristic' | 'fallback';
}

export const WeeklyScheduleGrid: React.FC<WeeklyScheduleGridProps> = ({
  fixedBlocks,
  aiSuggestions,
  isGenerating,
  isRePlanning,
  selectedCourseFilter,
  onCancelClass,
  onRestoreClass,
  onTriggerReplan,
  aiSource,
}) => {
  // Layer visibility toggles
  const [showRoutine, setShowRoutine] = useState<boolean>(true);
  const [showAIStudy, setShowAIStudy] = useState<boolean>(true);
  const [selectedBlockDetail, setSelectedBlockDetail] = useState<ScheduleBlockItem | null>(null);

  // Combine fixed blocks & AI suggestions into unified items
  const allItems: ScheduleBlockItem[] = [
    ...fixedBlocks.map((b) => ({
      id: b.id,
      day: b.day,
      startTime: b.startTime,
      endTime: b.endTime,
      label: b.label,
      type: b.type,
      isAISuggested: false,
      courseCode: b.courseCode,
      room: b.room,
      isCancelled: b.isCancelled,
    })),
    ...(showAIStudy
      ? aiSuggestions.map((ai) => ({
          id: ai.id,
          day: ai.day,
          startTime: ai.startTime,
          endTime: ai.endTime,
          label: ai.courseOrTask,
          subLabel: ai.reason,
          type: 'ai-study' as const,
          isAISuggested: true,
          courseCode: ai.courseCode || ai.courseOrTask.split(':')[0]?.trim(),
          reason: ai.reason,
        }))
      : []),
  ];

  // Hours array for the vertical axis (6 AM to 11 PM / 12 AM)
  const hours = Array.from({ length: TOTAL_GRID_HOURS }, (_, i) => GRID_START_HOUR + i);

  // Day metadata for headers
  const dayDetails: Record<DayOfWeek, { label: string; full: string; isClassDay: boolean; note?: string }> = {
    Sun: { label: 'Sun', full: 'Sunday', isClassDay: true, note: 'Classes' },
    Mon: { label: 'Mon', full: 'Monday', isClassDay: true, note: 'Classes' },
    Tue: { label: 'Tue', full: 'Tuesday', isClassDay: true, note: 'Classes' },
    Wed: { label: 'Wed', full: 'Wednesday', isClassDay: true, note: 'Classes' },
    Thu: { label: 'Thu', full: 'Thursday', isClassDay: false, note: 'Non-Class Day' },
    Fri: { label: 'Fri', full: 'Friday', isClassDay: false, note: 'RUET Holiday' },
    Sat: { label: 'Sat', full: 'Saturday', isClassDay: true, note: 'Classes' },
  };

  // Count cancelled classes
  const cancelledCount = fixedBlocks.filter((b) => b.isCancelled).length;

  return (
    <div className="bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs mb-6 transition-colors">
      
      {/* Calendar Controls Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
              <CalendarDays className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Weekly Adaptive Timetable (Google Calendar View)</span>
            </h2>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 uppercase tracking-wider">
              <Sparkles className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
              {aiSource === 'gemini' ? 'Gemini AI Optimized' : 'Heuristic Auto-Pacing'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            RUET Schedule: Sun, Mon, Tue, Wed, Sat classes • Thu/Fri non-class & holiday • Proportional 18-hour time grid.
          </p>
        </div>

        {/* Toggles, Cancelled count, and Manual Replan */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Layer toggles */}
          <button
            type="button"
            onClick={() => setShowRoutine(!showRoutine)}
            className={`px-2.5 py-1 rounded text-xs font-semibold uppercase tracking-wider border transition-all cursor-pointer ${
              showRoutine
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
                : 'bg-white dark:bg-[#1c2333] text-slate-400 border-slate-200 dark:border-slate-800 opacity-60'
            }`}
          >
            Routine ({showRoutine ? 'On' : 'Off'})
          </button>

          <button
            type="button"
            onClick={() => setShowAIStudy(!showAIStudy)}
            className={`px-2.5 py-1 rounded text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
              showAIStudy
                ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                : 'bg-white dark:bg-[#1c2333] text-slate-400 border-slate-200 dark:border-slate-800 opacity-60'
            }`}
          >
            AI Study ({aiSuggestions.length})
          </button>

          {cancelledCount > 0 && (
            <span className="text-[11px] font-bold text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/70 border border-amber-300 dark:border-amber-800 rounded px-2 py-1">
              {cancelledCount} Class{cancelledCount > 1 ? 'es' : ''} Cancelled
            </span>
          )}

          <button
            type="button"
            onClick={onTriggerReplan}
            disabled={isGenerating || isRePlanning}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs disabled:opacity-50 transition-all cursor-pointer"
          >
            {isGenerating || isRePlanning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Re-planning...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Re-plan Week</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Legend & Cancel Class Hint */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800">
        <div className="flex items-center gap-3.5 flex-wrap">
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">Legend:</span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded bg-sky-50 dark:bg-sky-950/80 border border-sky-300 dark:border-sky-700"></span>
            Fixed RUET Class (Click × to cancel)
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-400 dark:border-emerald-700"></span>
            AI-Suggested Study Block
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700"></span>
            Sleep & Meal Routine
          </span>
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span className="w-3 h-3 rounded bg-amber-50 dark:bg-amber-950/80 border border-amber-300 dark:border-amber-700 border-dashed"></span>
            Cancelled Class (Freed for Study)
          </span>
        </div>

        <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
          💡 <span className="font-bold">Interactive Test:</span> Click the <span className="font-mono font-bold text-slate-700 dark:text-slate-200">×</span> icon on any class block to free that slot and trigger instant AI re-scheduling.
        </div>
      </div>

      {/* Cancelled Classes Action Banner */}
      {cancelledCount > 0 && (
        <div className="bg-amber-50/95 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800/80 rounded-lg p-3 my-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
            <RotateCcw className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
            <span>
              {cancelledCount} Class Session{cancelledCount > 1 ? 's' : ''} Cancelled (Freed for AI Study):
            </span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {fixedBlocks
              .filter((b) => b.isCancelled)
              .map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => onRestoreClass(b.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold bg-white dark:bg-[#1c2333] hover:bg-amber-100 dark:hover:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800 rounded-md px-2.5 py-1 shadow-2xs transition-colors cursor-pointer"
                  title="Click to restore this class and remove the AI study block in this slot"
                >
                  <RotateCcw className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                  <span>Restore {b.courseCode || b.label} ({b.day} {formatTimeDisplay(b.startTime)})</span>
                </button>
              ))}

            {cancelledCount > 1 && (
              <button
                type="button"
                onClick={() => {
                  fixedBlocks.filter((b) => b.isCancelled).forEach((b) => onRestoreClass(b.id));
                }}
                className="text-[11px] font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 underline ml-1 cursor-pointer"
              >
                Restore All
              </button>
            )}
          </div>
        </div>
      )}

      {/* Re-planning Overlay / Alert Banner when cancelling a class */}
      {isRePlanning && (
        <div className="bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 rounded-lg p-2.5 my-3 flex items-center justify-between animate-pulse">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>Schedule Re-planning in progress...</span>
          </div>
          <span className="text-[10px] text-indigo-700 dark:text-indigo-300 font-medium">AI recalculating danger priorities</span>
        </div>
      )}

      {/* TIME-GRID CALENDAR CONTAINER */}
      <div className="relative mt-4 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto bg-slate-50/50 dark:bg-[#0f1117]/80">
        <div className="min-w-[840px] select-none">
          
          {/* Header Row: 7 Day Columns */}
          <div className="grid grid-cols-[60px_repeat(7,1fr)] bg-white dark:bg-[#161b26] border-b border-slate-200 dark:border-slate-800 sticky top-0 z-20 shadow-xs">
            {/* Corner time header */}
            <div className="p-2.5 text-center text-[10px] font-black uppercase text-slate-400 dark:text-slate-500 border-r border-slate-200 dark:border-slate-800 flex items-center justify-center">
              GMT+6
            </div>

            {/* 7 Days Columns */}
            {DAYS_OF_WEEK.map((day) => {
              const info = dayDetails[day];
              return (
                <div
                  key={day}
                  className={`p-2.5 text-center border-r border-slate-200 dark:border-slate-800 last:border-r-0 ${
                    day === 'Fri'
                      ? 'bg-rose-50/40 dark:bg-rose-950/20'
                      : !info.isClassDay
                      ? 'bg-emerald-50/30 dark:bg-emerald-950/20'
                      : 'bg-white dark:bg-[#161b26]'
                  }`}
                >
                  <div className="text-xs font-extrabold uppercase tracking-wider text-slate-800 dark:text-slate-200">
                    {info.full}
                  </div>
                  <div
                    className={`text-[10px] font-bold uppercase mt-0.5 px-1.5 py-0.2 rounded inline-block ${
                      day === 'Fri'
                        ? 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/60'
                        : !info.isClassDay
                        ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60'
                        : 'text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    {info.note}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Body: Left-side time axis + 7 Columns */}
          <div
            className="grid grid-cols-[60px_repeat(7,1fr)] relative"
            style={{ height: `${TOTAL_GRID_HEIGHT_PX}px` }}
          >
            {/* Left Axis: Hourly Labels */}
            <div className="border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b26] relative">
              {hours.map((hour, idx) => {
                const hourFormatted = hour === 12 ? '12 PM' : hour > 12 ? `${hour - 12} PM` : `${hour} AM`;
                return (
                  <div
                    key={hour}
                    className="absolute w-full text-right pr-2 text-[10px] font-mono font-bold text-slate-400 dark:text-slate-500"
                    style={{
                      top: `${idx * HOUR_HEIGHT_PX - 7}px`,
                    }}
                  >
                    {hourFormatted}
                  </div>
                );
              })}
            </div>

            {/* Background Grid Lines (Horizontal Hourly Rows) */}
            <div className="absolute inset-0 left-[60px] pointer-events-none">
              {hours.map((hour, idx) => (
                <div
                  key={hour}
                  className="absolute w-full border-t border-slate-200/80 dark:border-slate-800/80"
                  style={{ top: `${idx * HOUR_HEIGHT_PX}px` }}
                >
                  {/* Subtle 30-min dashed line */}
                  <div
                    className="w-full border-t border-slate-100 dark:border-slate-800/40 border-dashed"
                    style={{ marginTop: `${HOUR_HEIGHT_PX / 2}px` }}
                  />
                </div>
              ))}
            </div>

            {/* 7 Columns for Blocks */}
            {DAYS_OF_WEEK.map((day) => {
              const dayItems = allItems.filter((item) => {
                if (item.day !== day) return false;
                if (!showRoutine && (item.type === 'sleep' || item.type === 'meal')) return false;
                if (selectedCourseFilter && item.courseCode && item.courseCode !== selectedCourseFilter) return false;
                return true;
              });

              return (
                <div
                  key={day}
                  className="relative border-r border-slate-200 dark:border-slate-800 last:border-r-0 h-full"
                >
                  {dayItems.map((item) => {
                    const { top, height } = calculateBlockPosition(item.startTime, item.endTime);

                    // Color palettes for block types in light & dark modes
                    let blockClasses = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300';
                    let isClass = item.type === 'class';
                    let isStudy = item.type === 'ai-study';

                    if (item.isCancelled) {
                      blockClasses = 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800/80 border-dashed text-amber-900 dark:text-amber-300/80 line-through opacity-60';
                    } else if (isClass) {
                      blockClasses = 'bg-sky-50/95 dark:bg-[#14263e] border-sky-300 dark:border-sky-800/90 text-sky-950 dark:text-sky-100 hover:border-sky-400 dark:hover:border-sky-600 shadow-2xs';
                    } else if (isStudy) {
                      blockClasses = 'bg-emerald-50/95 dark:bg-[#122e23] border-emerald-300 dark:border-emerald-800/90 text-emerald-950 dark:text-emerald-100 hover:border-emerald-400 dark:hover:border-emerald-600 shadow-2xs ring-1 ring-emerald-400/30 dark:ring-emerald-500/20';
                    } else if (item.type === 'sleep') {
                      blockClasses = 'bg-slate-100/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 opacity-70';
                    } else if (item.type === 'meal') {
                      blockClasses = 'bg-slate-100/90 dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400';
                    }

                    return (
                      <div
                        key={item.id}
                        onClick={() => setSelectedBlockDetail(item)}
                        className={`absolute left-1 right-1 rounded-md border p-1.5 text-xs transition-all overflow-hidden flex flex-col justify-between cursor-pointer group z-10 ${blockClasses}`}
                        style={{
                          top: `${top}px`,
                          height: `${Math.max(22, height - 2)}px`,
                        }}
                      >
                        {/* Block Header: Title & Action (Cancel / Restore button) */}
                        <div className="flex items-start justify-between gap-1">
                          <div className="font-bold text-[11px] leading-tight truncate">
                            {isStudy && <span className="text-emerald-700 dark:text-emerald-400 mr-1 font-black">✦</span>}
                            {item.label}
                          </div>

                          {/* Cancel / Restore Button on Class Blocks */}
                          {isClass && (
                            <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                              {item.isCancelled ? (
                                <button
                                  type="button"
                                  onClick={() => onRestoreClass(item.id)}
                                  className="text-[9px] font-bold text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 bg-white/80 dark:bg-slate-800/90 border border-amber-300 dark:border-amber-700 rounded px-1 py-0.2 flex items-center gap-0.5 cursor-pointer shadow-xs"
                                  title="Uncancel class"
                                >
                                  <RotateCcw className="w-2.5 h-2.5" />
                                  <span>Undo</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => onCancelClass(item.id)}
                                  className="w-4 h-4 rounded-full bg-sky-200/80 dark:bg-sky-900/80 hover:bg-red-500 hover:text-white text-sky-900 dark:text-sky-200 flex items-center justify-center transition-colors cursor-pointer"
                                  title="Cancel this class session to free time for AI study"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Block Subtitle / Room / AI Reason */}
                        {height >= 38 && (
                          <div className="text-[10px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                            {item.room && <span>📍 {item.room}</span>}
                            {item.reason && (
                              <span className="text-emerald-900 dark:text-emerald-300 font-semibold truncate block">
                                {item.reason}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Block Footer: Time Range */}
                        {height >= 50 && (
                          <div className="text-[9px] font-mono text-slate-500 dark:text-slate-400 mt-auto flex items-center justify-between">
                            <span>
                              {formatTimeDisplay(item.startTime)} – {formatTimeDisplay(item.endTime)}
                            </span>
                            {item.isCancelled && (
                              <span className="text-amber-800 dark:text-amber-400 font-bold uppercase text-[8px]">
                                Cancelled
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>

        </div>
      </div>

      {/* Block Details Modal / Floating Drawer */}
      {selectedBlockDetail && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4">
          <div className="bg-white dark:bg-[#161b26] rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl max-w-md w-full p-5 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${
                    selectedBlockDetail.isAISuggested
                      ? 'bg-emerald-50 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                      : selectedBlockDetail.type === 'class'
                      ? 'bg-sky-50 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {selectedBlockDetail.isAISuggested ? 'AI Study Session' : selectedBlockDetail.type}
                </span>
                <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mt-1">
                  {selectedBlockDetail.label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedBlockDetail(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-[#1c2333] p-3 rounded-lg border border-slate-200 dark:border-slate-700">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400 font-medium">Day & Time:</span>
                <span className="font-bold font-mono text-slate-800 dark:text-slate-100">
                  {selectedBlockDetail.day}, {formatTimeDisplay(selectedBlockDetail.startTime)} – {formatTimeDisplay(selectedBlockDetail.endTime)}
                </span>
              </div>

              {selectedBlockDetail.room && (
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">Room Location:</span>
                  <span className="font-semibold text-slate-800 dark:text-slate-100">{selectedBlockDetail.room}</span>
                </div>
              )}

              {selectedBlockDetail.reason && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] font-bold text-emerald-900 dark:text-emerald-300 block mb-0.5">Study Focus & Target:</span>
                  <p className="text-emerald-950 dark:text-emerald-200 font-medium">{selectedBlockDetail.reason}</p>
                </div>
              )}

              {selectedBlockDetail.isCancelled && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-700 text-amber-800 dark:text-amber-300 font-bold">
                  ⚠️ This class was cancelled. The time slot is automatically available for AI adaptive study.
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              {selectedBlockDetail.type === 'class' && (
                <>
                  {selectedBlockDetail.isCancelled ? (
                    <button
                      type="button"
                      onClick={() => {
                        onRestoreClass(selectedBlockDetail.id);
                        setSelectedBlockDetail(null);
                      }}
                      className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider bg-indigo-600 text-white hover:bg-indigo-700 cursor-pointer"
                    >
                      Restore Class
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onCancelClass(selectedBlockDetail.id);
                        setSelectedBlockDetail(null);
                      }}
                      className="px-3 py-1.5 rounded text-xs font-bold uppercase tracking-wider bg-red-50 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 hover:bg-red-100 dark:hover:bg-red-900/60 cursor-pointer"
                    >
                      Cancel Class Session
                    </button>
                  )}
                </>
              )}
              <button
                type="button"
                onClick={() => setSelectedBlockDetail(null)}
                className="px-3 py-1.5 rounded text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

};
