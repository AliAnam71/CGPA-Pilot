import React, { useState, useEffect } from 'react';
import { ScheduleBlockItem, DayOfWeek, ComputedCourseStats } from '../types';
import { timeToMinutes, formatTimeDisplay } from '../utils/calculations';
import { Clock, Sparkles, BookOpen, AlertTriangle, Coffee, Compass, CheckCircle2, ChevronRight } from 'lucide-react';

interface RightNowCardProps {
  allBlocks: ScheduleBlockItem[];
  courseStats: ComputedCourseStats[];
  onOpenChat: () => void;
}

export const RightNowCard: React.FC<RightNowCardProps> = ({ allBlocks, courseStats, onOpenChat }) => {
  // Use current system time or allow user to pick time for demo testing
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [simulatedDay, setSimulatedDay] = useState<DayOfWeek | 'auto'>('auto');
  const [simulatedTime, setSimulatedTime] = useState<string>('auto'); // "HH:MM" or "auto"

  // Live timer tick
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentDate(new Date());
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Compute active day of week
  const dayIndex = currentDate.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const dayNames: DayOfWeek[] = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const activeDay: DayOfWeek = simulatedDay === 'auto' ? dayNames[dayIndex] : simulatedDay;

  // Compute active time in minutes
  let currentMinutes: number;
  let currentTimeStr: string;

  if (simulatedTime === 'auto') {
    currentMinutes = currentDate.getHours() * 60 + currentDate.getMinutes();
    currentTimeStr = `${currentDate.getHours().toString().padStart(2, '0')}:${currentDate.getMinutes().toString().padStart(2, '0')}`;
  } else {
    currentMinutes = timeToMinutes(simulatedTime);
    currentTimeStr = simulatedTime;
  }

  // Find active block for this day and time
  const todayBlocks = allBlocks
    .filter((b) => b.day === activeDay && !b.isCancelled)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  const activeBlock = todayBlocks.find((b) => {
    const s = timeToMinutes(b.startTime);
    const e = timeToMinutes(b.endTime);
    return currentMinutes >= s && currentMinutes < e;
  });

  const nextBlock = todayBlocks.find((b) => {
    const s = timeToMinutes(b.startTime);
    return s > currentMinutes;
  });

  // Calculate minutes remaining or minutes until next
  let timeRemainingMins = 0;
  if (activeBlock) {
    timeRemainingMins = timeToMinutes(activeBlock.endTime) - currentMinutes;
  } else if (nextBlock) {
    timeRemainingMins = timeToMinutes(nextBlock.startTime) - currentMinutes;
  }

  // Find most critical course priority
  const criticalCourse = [...courseStats].sort((a, b) => b.urgencyScore - a.urgencyScore)[0];

  const isClassDay = ['Sun', 'Mon', 'Tue', 'Wed', 'Sat'].includes(activeDay);
  const isHoliday = activeDay === 'Fri';

  return (
    <div className="bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs transition-colors mb-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3.5 border-b border-slate-100 dark:border-slate-800">
        
        {/* Left: Real-time Status Badge & RUET Context */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-10 h-10 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold shrink-0">
            <Compass className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Right Now • {activeDay}, {formatTimeDisplay(currentTimeStr)}
              </span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider border ${
                  isHoliday
                    ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                    : isClassDay
                    ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                {isHoliday ? 'Academic Holiday (Friday)' : isClassDay ? 'Class Day' : 'Non-Class Study Day (Thursday)'}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-slate-100 tracking-tight mt-0.5">
              {activeBlock ? activeBlock.label : nextBlock ? `Free Slot • Next up: ${nextBlock.label}` : 'Routine Rest / Flexible Free Time'}
            </h2>
          </div>
        </div>

        {/* Right: Quick Simulation Selector & Action */}
        <div className="flex items-center gap-2 self-start md:self-auto flex-wrap">
          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#1c2333] border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md text-xs">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Simulate Day:</span>
            <select
              value={simulatedDay}
              onChange={(e) => setSimulatedDay(e.target.value as any)}
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="auto" className="dark:bg-[#1c2333]">Live ({dayNames[dayIndex]})</option>
              <option value="Sun" className="dark:bg-[#1c2333]">Sun (Class)</option>
              <option value="Mon" className="dark:bg-[#1c2333]">Mon (Class)</option>
              <option value="Tue" className="dark:bg-[#1c2333]">Tue (Class)</option>
              <option value="Wed" className="dark:bg-[#1c2333]">Wed (Class)</option>
              <option value="Thu" className="dark:bg-[#1c2333]">Thu (Free Day)</option>
              <option value="Fri" className="dark:bg-[#1c2333]">Fri (Holiday)</option>
              <option value="Sat" className="dark:bg-[#1c2333]">Sat (Class)</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-[#1c2333] border border-slate-200 dark:border-slate-700 px-2.5 py-1 rounded-md text-xs">
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Simulate Time:</span>
            <select
              value={simulatedTime}
              onChange={(e) => setSimulatedTime(e.target.value)}
              className="bg-transparent text-xs font-semibold text-slate-700 dark:text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value="auto" className="dark:bg-[#1c2333]">Live Now</option>
              <option value="08:30" className="dark:bg-[#1c2333]">08:30 AM (Morning Class)</option>
              <option value="12:00" className="dark:bg-[#1c2333]">12:00 PM (Study/Free)</option>
              <option value="14:30" className="dark:bg-[#1c2333]">02:30 PM (Lab Sessional)</option>
              <option value="17:30" className="dark:bg-[#1c2333]">05:30 PM (Adaptive Study)</option>
              <option value="21:45" className="dark:bg-[#1c2333]">09:45 PM (Night Study)</option>
            </select>
          </div>

          <button
            onClick={onOpenChat}
            className="inline-flex items-center gap-1 px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-indigo-50 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Ask Advisor</span>
          </button>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 pt-3.5">
        
        {/* Card 1: Active Session Detail */}
        <div className="bg-slate-50/70 dark:bg-[#1c2333]/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                {activeBlock?.type === 'class' ? (
                  <BookOpen className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                ) : activeBlock?.isAISuggested ? (
                  <Sparkles className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <Coffee className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
                )}
                {activeBlock ? 'Current Activity' : 'Current Status'}
              </span>
              {activeBlock && (
                <span className="font-mono text-slate-700 dark:text-slate-300">
                  {formatTimeDisplay(activeBlock.startTime)} – {formatTimeDisplay(activeBlock.endTime)}
                </span>
              )}
            </div>

            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {activeBlock
                ? activeBlock.label
                : nextBlock
                ? `Free until next block at ${formatTimeDisplay(nextBlock.startTime)}`
                : 'No more scheduled blocks today.'}
            </p>

            {activeBlock?.room && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium">📍 {activeBlock.room}</p>
            )}

            {activeBlock?.reason && (
              <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-medium mt-1 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800/80 rounded px-2 py-1">
                💡 <span className="font-bold">Goal:</span> {activeBlock.reason}
              </p>
            )}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 font-medium">
              {activeBlock ? 'Remaining in block:' : 'Time until next item:'}
            </span>
            <span className="font-bold font-mono text-slate-800 dark:text-slate-200 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5">
              {timeRemainingMins > 0 ? `${timeRemainingMins} mins` : 'Completed'}
            </span>
          </div>
        </div>

        {/* Card 2: Next Upcoming Task */}
        <div className="bg-slate-50/70 dark:bg-[#1c2333]/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                <span>Next on Schedule</span>
              </span>
              {nextBlock && (
                <span className="font-mono text-indigo-700 dark:text-indigo-300 font-bold">
                  {formatTimeDisplay(nextBlock.startTime)}
                </span>
              )}
            </div>

            {nextBlock ? (
              <div>
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">{nextBlock.label}</p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-medium">
                  {nextBlock.type === 'class'
                    ? nextBlock.room || 'University Lecture'
                    : nextBlock.isAISuggested
                    ? `AI Study Session • ${nextBlock.reason || 'Concept practice'}`
                    : 'Scheduled routine'}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400 italic">Day schedule completed. Rest or review notes freely.</p>
            )}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Prepared for class/task?</span>
            <span className="text-indigo-600 dark:text-indigo-400 font-bold flex items-center gap-0.5">
              <CheckCircle2 className="w-3 h-3" /> Ready
            </span>
          </div>
        </div>

        {/* Card 3: Top Academic Urgency Action Item */}
        <div className="bg-slate-50/70 dark:bg-[#1c2333]/60 border border-slate-200 dark:border-slate-800 rounded-lg p-3 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
              <span className="flex items-center gap-1 text-rose-700 dark:text-rose-400">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Top Academic Priority</span>
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300">
                {criticalCourse?.code}
              </span>
            </div>

            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {criticalCourse?.primaryFocusReason}
            </p>
            
            {criticalCourse?.hasMissedCT && (
              <p className="text-[11px] text-rose-700 dark:text-rose-300 font-medium mt-1 bg-rose-50/80 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/80 rounded px-2 py-0.5">
                ⚠️ Absent on CT2 (0/20). Make sure to ace CT3/CT4 to recover your CGPA!
              </p>
            )}
          </div>

          <div className="mt-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px]">
            <span className="text-slate-500 dark:text-slate-400 font-medium">Danger Score:</span>
            <span className="font-bold text-rose-700 dark:text-rose-400 font-mono">
              {criticalCourse?.dangerScore || criticalCourse?.urgencyScore || 0}/100
            </span>
          </div>
        </div>

      </div>
    </div>
  );
};
