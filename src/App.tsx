import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Course, FixedBlock, AISuggestedBlock, ScheduleBlockItem, Assignment } from './types';
import { SAMPLE_RUET_COURSES, SAMPLE_RUET_FIXED_BLOCKS } from './data/sampleData';
import {
  computeCourseStats,
  calculateFreeTimeBlocks,
  generateClientFallbackSchedule,
  timeToMinutes,
} from './utils/calculations';
import {
  verifyAndRebalanceAllocation,
  AllocationCheckResult,
} from './utils/allocationChecker';
import { Header } from './components/Header';
import { RightNowCard } from './components/RightNowCard';
import { AcademicSummaryPanel } from './components/AcademicSummaryPanel';
import { WeeklyScheduleGrid } from './components/WeeklyScheduleGrid';
import { ChatPanel } from './components/ChatPanel';
import { CustomDataEditor } from './components/CustomDataEditor';
import { DebugAllocationPanel } from './components/DebugAllocationPanel';

export const App: React.FC = () => {
  // Main State
  const [courses, setCourses] = useState<Course[]>(SAMPLE_RUET_COURSES);
  const [fixedBlocks, setFixedBlocks] = useState<FixedBlock[]>(SAMPLE_RUET_FIXED_BLOCKS);
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestedBlock[]>([]);
  const [allocationResult, setAllocationResult] = useState<AllocationCheckResult | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isRePlanning, setIsRePlanning] = useState<boolean>(false);
  const [aiSource, setAiSource] = useState<'gemini' | 'heuristic' | 'fallback'>('gemini');

  // UI state
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string | null>(null);

  // Derived calculations
  const courseStats = useMemo(() => computeCourseStats(courses), [courses]);
  const freeBlocks = useMemo(() => calculateFreeTimeBlocks(fixedBlocks), [fixedBlocks]);

  // Combined blocks for "Right Now" calculation
  const allCurrentBlocks = useMemo<ScheduleBlockItem[]>(() => {
    return [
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
      ...aiSuggestions.map((ai) => ({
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
      })),
    ];
  }, [fixedBlocks, aiSuggestions]);

  // Function to call Gemini API to generate the adaptive schedule
  const generateSchedule = useCallback(
    async (
      currentStats = courseStats,
      currentFree = freeBlocks,
      isReplanTrigger = false,
      freedSlot?: { day: string; startTime: string; endTime: string; courseCode?: string }
    ) => {
      if (isReplanTrigger) {
        setIsRePlanning(true);
      } else {
        setIsGenerating(true);
      }

      try {
        const payloadCourses = currentStats.map((c) => ({
          id: c.id,
          code: c.code,
          name: c.name,
          ctAverage: c.ctAverage,
          hasMissedCT: c.hasMissedCT,
          attendancePercent: c.attendancePercent,
          attendanceMarks: c.attendanceMarks,
          dangerScore: c.dangerScore,
          dangerTier: c.dangerTier,
          urgencyScore: c.urgencyScore,
          assignments: c.assignments,
          upcomingDeadlines: c.upcomingDeadlines,
          examDate: c.examDate,
          daysUntilExam: c.daysUntilExam,
          primaryFocusReason: c.primaryFocusReason,
        }));

        const requestBody = {
          courses: payloadCourses,
          freeBlocks: currentFree,
          forceFresh: isReplanTrigger,
          freedSlot: freedSlot || undefined,
        };

        console.log('[CGPA Pilot Client] -> Calling /api/suggest-schedule with payload:', requestBody);

        const response = await fetch('/api/suggest-schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        console.log('[CGPA Pilot Client] <- /api/suggest-schedule response received:', data);

        if (data.suggestions && Array.isArray(data.suggestions) && data.suggestions.length > 0) {
          let suggestionsList = data.suggestions;

          // Double check: If a class slot was cancelled/freed, ensure it is filled in the schedule!
          if (freedSlot) {
            const hasFreedSlot = suggestionsList.some(
              (s: any) => s.day === freedSlot.day && s.startTime === freedSlot.startTime
            );
            if (!hasFreedSlot) {
              console.warn('[CGPA Pilot Client] Freed slot missing in AI response, inserting high-priority catch-up block.');
              const topCourse = [...currentStats].sort((a, b) => b.urgencyScore - a.urgencyScore)[0];
              suggestionsList = [
                {
                  day: freedSlot.day,
                  startTime: freedSlot.startTime,
                  endTime: freedSlot.endTime,
                  courseOrTask: `${topCourse.code}: ${topCourse.name}`,
                  reason: `Freed class sprint: Urgent catch-up on ${topCourse.code}`,
                },
                ...suggestionsList,
              ];
            }
          }

          const formatted: AISuggestedBlock[] = suggestionsList.map((item: any, idx: number) => ({
            id: `ai-sug-${item.day}-${item.startTime}-${idx}`,
            day: item.day,
            startTime: item.startTime,
            endTime: item.endTime,
            courseOrTask: item.courseOrTask,
            reason: item.reason,
          }));

          // Run allocation verification and enforcement pass
          const auditResult = verifyAndRebalanceAllocation(formatted, currentStats);
          setAiSuggestions(auditResult.rebalancedBlocks);
          setAllocationResult(auditResult);
          setAiSource(data.source || 'gemini');
        } else {
          // Heuristic fallback
          console.warn('[CGPA Pilot Client] No suggestions returned from API, using fallback generator.');
          const fallback = generateClientFallbackSchedule(currentStats, currentFree);
          const formattedFallback: AISuggestedBlock[] = fallback.map((f, idx) => ({
            id: `fallback-${f.day}-${f.startTime}-${idx}`,
            ...f,
          }));
          const auditResult = verifyAndRebalanceAllocation(formattedFallback, currentStats);
          setAiSuggestions(auditResult.rebalancedBlocks);
          setAllocationResult(auditResult);
          setAiSource('fallback');
        }
      } catch (err) {
        console.warn('[CGPA Pilot Client] API call failed, using deterministic fallback scheduler:', err);
        const fallback = generateClientFallbackSchedule(currentStats, currentFree);
        const formattedFallback: AISuggestedBlock[] = fallback.map((f, idx) => ({
          id: `fallback-${f.day}-${f.startTime}-${idx}`,
          ...f,
        }));
        const auditResult = verifyAndRebalanceAllocation(formattedFallback, currentStats);
        setAiSuggestions(auditResult.rebalancedBlocks);
        setAllocationResult(auditResult);
        setAiSource('fallback');
      } finally {
        setIsGenerating(false);
        setIsRePlanning(false);
      }
    },
    [courseStats, freeBlocks]
  );

  // Initial load: generate initial AI suggestions
  useEffect(() => {
    // Immediate deterministic initial population so UI is never blank
    const initialFallback = generateClientFallbackSchedule(courseStats, freeBlocks);
    const formattedFallback: AISuggestedBlock[] = initialFallback.map((f, idx) => ({
      id: `init-${f.day}-${f.startTime}-${idx}`,
      ...f,
    }));
    const auditResult = verifyAndRebalanceAllocation(formattedFallback, courseStats);
    setAiSuggestions(auditResult.rebalancedBlocks);
    setAllocationResult(auditResult);

    // Then attempt live Gemini refinement
    generateSchedule(courseStats, freeBlocks, false);
  }, []);

  // Update attendance handler
  const handleUpdateAttendance = (courseId: string, percent: number | null) => {
    setCourses((prev) => {
      const updated = prev.map((c) => (c.id === courseId ? { ...c, attendancePercent: percent } : c));
      const newStats = computeCourseStats(updated);
      generateSchedule(newStats, freeBlocks, true);
      return updated;
    });
  };

  // Update course assignments handler
  const handleUpdateAssignments = (courseId: string, assignments: Assignment[]) => {
    setCourses((prev) => {
      const updated = prev.map((c) => (c.id === courseId ? { ...c, assignments } : c));
      const newStats = computeCourseStats(updated);
      generateSchedule(newStats, freeBlocks, true);
      return updated;
    });
  };

  // Cancel Class Interaction: Marks block cancelled, frees time, triggers live re-plan!
  const handleCancelClass = (blockId: string) => {
    const targetBlock = fixedBlocks.find((b) => b.id === blockId);
    const updatedBlocks = fixedBlocks.map((b) =>
      b.id === blockId ? { ...b, isCancelled: true } : b
    );
    setFixedBlocks(updatedBlocks);

    // Recompute free time for updated blocks immediately
    const updatedFree = calculateFreeTimeBlocks(updatedBlocks);
    const freedSlotInfo = targetBlock
      ? {
          day: targetBlock.day,
          startTime: targetBlock.startTime,
          endTime: targetBlock.endTime,
          courseCode: targetBlock.courseCode,
        }
      : undefined;

    console.log('[CGPA Pilot Client] Class cancelled. Freed Slot Info:', freedSlotInfo);
    generateSchedule(courseStats, updatedFree, true, freedSlotInfo);
  };

  // Restore Class Interaction: Uncancels block, clears the AI block in that slot, and recalculates
  const handleRestoreClass = (blockId: string) => {
    const targetBlock = fixedBlocks.find((b) => b.id === blockId);
    if (!targetBlock) return;

    console.log('[CGPA Pilot Client] Restoring class block:', targetBlock);

    const updatedBlocks = fixedBlocks.map((b) =>
      b.id === blockId ? { ...b, isCancelled: false } : b
    );
    setFixedBlocks(updatedBlocks);

    // Immediately remove any AI suggestions overlapping with this restored class
    const targetStart = timeToMinutes(targetBlock.startTime);
    const targetEnd = timeToMinutes(targetBlock.endTime);

    const filteredSuggestions = aiSuggestions.filter((s) => {
      if (s.day !== targetBlock.day) return true;
      const sStart = timeToMinutes(s.startTime);
      const sEnd = timeToMinutes(s.endTime);
      const overlaps = Math.max(sStart, targetStart) < Math.min(sEnd, targetEnd);
      return !overlaps;
    });
    setAiSuggestions(filteredSuggestions);

    const updatedFree = calculateFreeTimeBlocks(updatedBlocks);
    generateSchedule(courseStats, updatedFree, true);
  };

  // Custom data save
  const handleSaveCustomData = (newCourses: Course[], newBlocks: FixedBlock[]) => {
    setCourses(newCourses);
    setFixedBlocks(newBlocks);
    const newStats = computeCourseStats(newCourses);
    const newFree = calculateFreeTimeBlocks(newBlocks);
    generateSchedule(newStats, newFree, true);
  };

  // Reset to default sample data
  const handleResetToDefaults = () => {
    setCourses(SAMPLE_RUET_COURSES);
    setFixedBlocks(SAMPLE_RUET_FIXED_BLOCKS);
    const defaultStats = computeCourseStats(SAMPLE_RUET_COURSES);
    const defaultFree = calculateFreeTimeBlocks(SAMPLE_RUET_FIXED_BLOCKS);
    generateSchedule(defaultStats, defaultFree, true);
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-[#0f1117] text-slate-900 dark:text-slate-100 font-sans antialiased flex flex-col transition-colors duration-200">
      {/* 1. Header */}
      <Header
        isCustomMode={isCustomMode}
        onToggleCustomMode={() => setIsCustomMode(!isCustomMode)}
        onOpenChat={() => setIsChatOpen(true)}
        isGenerating={isGenerating}
        aiSource={aiSource}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        
        {/* Custom Data Editor (Collapsible) */}
        {isCustomMode && (
          <CustomDataEditor
            courses={courses}
            fixedBlocks={fixedBlocks}
            onSave={handleSaveCustomData}
            onReset={handleResetToDefaults}
            onClose={() => setIsCustomMode(false)}
          />
        )}

        {/* 2. Top "RIGHT NOW" Card */}
        <RightNowCard
          allBlocks={allCurrentBlocks}
          courseStats={courseStats}
          onOpenChat={() => setIsChatOpen(true)}
        />

        {/* 3. Condensed Course Summary Cards (5 RUET courses with CTs & Attendance) */}
        <AcademicSummaryPanel
          courseStats={courseStats}
          onUpdateAttendance={handleUpdateAttendance}
          onUpdateAssignments={handleUpdateAssignments}
          selectedCourseFilter={selectedCourseFilter}
          onSelectCourseFilter={setSelectedCourseFilter}
        />

        {/* 4. The Full Weekly Time-Grid Calendar (Google Calendar style) */}
        <WeeklyScheduleGrid
          fixedBlocks={fixedBlocks}
          aiSuggestions={aiSuggestions}
          isGenerating={isGenerating}
          isRePlanning={isRePlanning}
          selectedCourseFilter={selectedCourseFilter}
          onCancelClass={handleCancelClass}
          onRestoreClass={handleRestoreClass}
          onTriggerReplan={() => generateSchedule(courseStats, freeBlocks, true)}
          aiSource={aiSource}
        />

        {/* 5. Allocation Verification & Debug Panel */}
        <DebugAllocationPanel
          allocationResult={allocationResult}
          aiSource={aiSource}
          onForceReplan={() => generateSchedule(courseStats, freeBlocks, true)}
        />
      </main>

      {/* 6. Floating AI Academic Advisor Chat Panel */}
      <ChatPanel
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        courses={courses}
        courseStats={courseStats}
        fixedBlocks={fixedBlocks}
        aiSuggestions={aiSuggestions}
        freeBlocks={freeBlocks}
        onApplyScheduleUpdate={(newSuggestions) => {
          const auditResult = verifyAndRebalanceAllocation(newSuggestions, courseStats);
          setAiSuggestions(auditResult.rebalancedBlocks);
          setAllocationResult(auditResult);
        }}
      />
    </div>
  );
};

export default App;
