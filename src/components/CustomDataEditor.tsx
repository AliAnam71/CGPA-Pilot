import React, { useState } from 'react';
import { Course, FixedBlock, CTScoreItem, CTStatus, DayOfWeek, FixedBlockType } from '../types';
import { RUET_DAYS_OF_WEEK, SAMPLE_RUET_COURSES, SAMPLE_RUET_FIXED_BLOCKS } from '../data/sampleData';
import { Plus, Trash2, RotateCcw, Sparkles, Edit3, BookOpen, Clock } from 'lucide-react';

interface CustomDataEditorProps {
  courses: Course[];
  fixedBlocks: FixedBlock[];
  onSave: (courses: Course[], fixedBlocks: FixedBlock[]) => void;
  onReset: () => void;
  onClose: () => void;
}

export const CustomDataEditor: React.FC<CustomDataEditorProps> = ({
  courses,
  fixedBlocks,
  onSave,
  onReset,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'courses' | 'blocks'>('courses');
  const [editableCourses, setEditableCourses] = useState<Course[]>(JSON.parse(JSON.stringify(courses)));
  const [editableBlocks, setEditableBlocks] = useState<FixedBlock[]>(JSON.parse(JSON.stringify(fixedBlocks)));

  // Course handlers
  const handleAddCourse = () => {
    const newCourse: Course = {
      id: `course-${Date.now()}`,
      code: 'NEW101',
      name: 'New Academic Course',
      creditHours: 3.0,
      ctItems: [
        { id: `ct1-${Date.now()}`, ctNumber: 1, score: null, maxScore: 20, status: 'unpublished' },
        { id: `ct2-${Date.now()}`, ctNumber: 2, score: null, maxScore: 20, status: 'unpublished' },
        { id: `ct3-${Date.now()}`, ctNumber: 3, score: null, maxScore: 20, status: 'unpublished' },
        { id: `ct4-${Date.now()}`, ctNumber: 4, score: null, maxScore: 20, status: 'unpublished' },
      ],
      attendancePercent: null,
      assignments: [],
      color: '#4f46e5',
    };
    setEditableCourses([...editableCourses, newCourse]);
  };

  const handleRemoveCourse = (id: string) => {
    setEditableCourses(editableCourses.filter((c) => c.id !== id));
  };

  const handleUpdateCourseField = (id: string, field: keyof Course, val: any) => {
    setEditableCourses(
      editableCourses.map((c) => (c.id === id ? { ...c, [field]: val } : c))
    );
  };

  const handleUpdateCT = (
    courseId: string,
    ctNumber: number,
    field: keyof CTScoreItem,
    value: any
  ) => {
    setEditableCourses(
      editableCourses.map((c) => {
        if (c.id !== courseId) return c;
        const newCTs = c.ctItems.map((ct) => {
          if (ct.ctNumber !== ctNumber) return ct;
          const updated = { ...ct, [field]: value };
          // Auto-adjust status if score is entered or cleared
          if (field === 'score') {
            if (value === null || value === '' || isNaN(value)) {
              updated.score = null;
              if (updated.status === 'published') updated.status = 'unpublished';
            } else {
              updated.score = Number(value);
              if (updated.score === 0) {
                // Could be missed or 0
              } else {
                updated.status = 'published';
              }
            }
          }
          return updated;
        });
        return { ...c, ctItems: newCTs };
      })
    );
  };

  // Fixed Block handlers
  const handleAddBlock = () => {
    const newBlock: FixedBlock = {
      id: `block-${Date.now()}`,
      day: 'Sun',
      startTime: '11:00',
      endTime: '12:30',
      label: 'New Class or Activity',
      type: 'class',
    };
    setEditableBlocks([...editableBlocks, newBlock]);
  };

  const handleRemoveBlock = (id: string) => {
    setEditableBlocks(editableBlocks.filter((b) => b.id !== id));
  };

  const handleUpdateBlockField = (id: string, field: keyof FixedBlock, val: any) => {
    setEditableBlocks(
      editableBlocks.map((b) => (b.id === id ? { ...b, [field]: val } : b))
    );
  };

  const handleSaveAndApply = () => {
    onSave(editableCourses, editableBlocks);
    onClose();
  };

  return (
    <div className="bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 shadow-sm mb-6 transition-colors">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>Custom Data Configuration Mode</span>
            </h2>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 uppercase">
              Full Edit Access
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-0.5">
            Modify course details, CT scores (out of 20), attendance, and fixed weekly schedule slots.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2">
          <div className="bg-slate-100 dark:bg-slate-800 p-1 rounded-lg flex gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('courses')}
              className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-all cursor-pointer ${
                activeTab === 'courses'
                  ? 'bg-white dark:bg-[#161b26] text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Courses & CTs ({editableCourses.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('blocks')}
              className={`px-3 py-1 text-xs font-bold uppercase rounded-md transition-all cursor-pointer ${
                activeTab === 'blocks'
                  ? 'bg-white dark:bg-[#161b26] text-indigo-700 dark:text-indigo-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              Fixed Routine ({editableBlocks.length})
            </button>
          </div>
        </div>
      </div>

      {/* Courses Tab */}
      {activeTab === 'courses' && (
        <div className="py-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Enrolled Courses & Assessment Scores
            </span>
            <button
              type="button"
              onClick={handleAddCourse}
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Course</span>
            </button>
          </div>

          <div className="space-y-3.5">
            {editableCourses.map((c) => (
              <div
                key={c.id}
                className="border border-slate-200 dark:border-slate-800 rounded-lg p-4 bg-slate-50/50 dark:bg-[#121620] space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                      Course Code:
                    </label>
                    <input
                      type="text"
                      value={c.code}
                      onChange={(e) => handleUpdateCourseField(c.id, 'code', e.target.value)}
                      className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                      Course Title / Name:
                    </label>
                    <input
                      type="text"
                      value={c.name}
                      onChange={(e) => handleUpdateCourseField(c.id, 'name', e.target.value)}
                      className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-semibold text-slate-800 dark:text-slate-100"
                    />
                  </div>

                  <div className="flex items-center gap-2 justify-end">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">
                        Attendance %:
                      </label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="Blank"
                        value={c.attendancePercent !== null ? c.attendancePercent : ''}
                        onChange={(e) => {
                          const val = e.target.value === '' ? null : Number(e.target.value);
                          handleUpdateCourseField(c.id, 'attendancePercent', val);
                        }}
                        className="w-20 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-xs font-mono font-bold text-slate-800 dark:text-slate-100"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveCourse(c.id)}
                      className="mt-4 p-1.5 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                      title="Delete Course"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* CT Scores Edit Sub-grid */}
                <div className="bg-white dark:bg-[#161b26] p-3 rounded-lg border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-2">
                    Class Test (CT) Scores (out of 20) & Status:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                    {c.ctItems.map((ct) => (
                      <div
                        key={ct.id}
                        className="border border-slate-200 dark:border-slate-700 rounded p-2 bg-slate-50 dark:bg-[#121620] text-xs space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 dark:text-slate-300">
                          <span>CT {ct.ctNumber}</span>
                          <select
                            value={ct.status}
                            onChange={(e) =>
                              handleUpdateCT(c.id, ct.ctNumber, 'status', e.target.value as CTStatus)
                            }
                            className="text-[10px] font-semibold bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 rounded px-1 py-0.5 cursor-pointer"
                          >
                            <option value="published">Published</option>
                            <option value="unpublished">Unpublished</option>
                            <option value="upcoming">Upcoming</option>
                            <option value="missed">Missed (Absent)</option>
                          </select>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-slate-500 dark:text-slate-400 font-bold">Score:</span>
                          <input
                            type="number"
                            min="0"
                            max="20"
                            placeholder="Null"
                            value={ct.score !== null ? ct.score : ''}
                            onChange={(e) =>
                              handleUpdateCT(
                                c.id,
                                ct.ctNumber,
                                'score',
                                e.target.value === '' ? null : Number(e.target.value)
                              )
                            }
                            className="w-16 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 text-xs font-mono font-bold text-slate-800 dark:text-slate-100"
                          />
                          <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">/ 20</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Fixed Blocks Tab */}
      {activeTab === 'blocks' && (
        <div className="py-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              Fixed Schedule Slots (Classes, Sleep, Meals)
            </span>
            <button
              type="button"
              onClick={handleAddBlock}
              className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Block</span>
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
            {editableBlocks.map((b) => (
              <div
                key={b.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 bg-slate-50 dark:bg-[#121620] border border-slate-200 dark:border-slate-800 rounded-lg text-xs"
              >
                {/* Day */}
                <div className="sm:col-span-2">
                  <select
                    value={b.day}
                    onChange={(e) => handleUpdateBlockField(b.id, 'day', e.target.value as DayOfWeek)}
                    className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-2 py-1 font-bold text-slate-800 dark:text-slate-100 cursor-pointer"
                  >
                    {RUET_DAYS_OF_WEEK.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Time Range */}
                <div className="sm:col-span-3 flex items-center gap-1">
                  <input
                    type="time"
                    value={b.startTime}
                    onChange={(e) => handleUpdateBlockField(b.id, 'startTime', e.target.value)}
                    className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded px-1.5 py-1 font-mono font-bold"
                  />
                  <span className="text-slate-400">-</span>
                  <input
                    type="time"
                    value={b.endTime}
                    onChange={(e) => handleUpdateBlockField(b.id, 'endTime', e.target.value)}
                    className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded px-1.5 py-1 font-mono font-bold"
                  />
                </div>

                {/* Label */}
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={b.label}
                    onChange={(e) => handleUpdateBlockField(b.id, 'label', e.target.value)}
                    placeholder="Block description"
                    className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-2 py-1 font-semibold text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500"
                  />
                </div>

                {/* Type */}
                <div className="sm:col-span-2">
                  <select
                    value={b.type}
                    onChange={(e) =>
                      handleUpdateBlockField(b.id, 'type', e.target.value as FixedBlockType)
                    }
                    className="w-full bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 font-semibold text-slate-700 dark:text-slate-200 cursor-pointer text-[11px]"
                  >
                    <option value="class">Class</option>
                    <option value="sleep">Sleep</option>
                    <option value="meal">Meal</option>
                    <option value="routine">Routine</option>
                  </select>
                </div>

                {/* Remove */}
                <div className="sm:col-span-1 text-right">
                  <button
                    type="button"
                    onClick={() => handleRemoveBlock(b.id)}
                    className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Footer Action Bar */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-200 dark:border-slate-800 mt-4">
        <button
          type="button"
          onClick={() => {
            onReset();
            setEditableCourses(JSON.parse(JSON.stringify(SAMPLE_RUET_COURSES)));
            setEditableBlocks(JSON.parse(JSON.stringify(SAMPLE_RUET_FIXED_BLOCKS)));
          }}
          className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset to RUET Default Data</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-white cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSaveAndApply}
            className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Apply & Regenerate Schedule</span>
          </button>
        </div>
      </div>
    </div>
  );
};
