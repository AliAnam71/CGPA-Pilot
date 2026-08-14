import React, { useState } from 'react';
import { Assignment, ComputedCourseStats } from '../types';
import { Plus, Trash2, Calendar, FileText, Check, X, AlertTriangle } from 'lucide-react';
import { getDaysLeft } from '../utils/calculations';

interface AssignmentModalProps {
  isOpen: boolean;
  course: ComputedCourseStats | null;
  onClose: () => void;
  onSaveAssignments: (courseId: string, assignments: Assignment[]) => void;
}

export const AssignmentModal: React.FC<AssignmentModalProps> = ({
  isOpen,
  course,
  onClose,
  onSaveAssignments,
}) => {
  if (!isOpen || !course) return null;

  const [assignments, setAssignments] = useState<Assignment[]>(
    course.assignments && course.assignments.length > 0
      ? course.assignments.map((a) => ({ ...a, maxMarks: a.maxMarks || 10 }))
      : []
  );

  // New assignment form state
  const [newTitle, setNewTitle] = useState('');
  const [newDueDate, setNewDueDate] = useState('2026-08-20');
  const [newMaxMarks, setNewMaxMarks] = useState(10);

  const handleAddAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newItem: Assignment = {
      id: `asg-${course.code.toLowerCase()}-${Date.now()}`,
      title: newTitle.trim(),
      dueDate: newDueDate,
      maxMarks: newMaxMarks || 10,
      weight: 15,
    };

    const updated = [...assignments, newItem];
    setAssignments(updated);
    setNewTitle('');
    setNewDueDate('2026-08-22');
    setNewMaxMarks(10);
  };

  const handleRemove = (id: string) => {
    const updated = assignments.filter((a) => a.id !== id);
    setAssignments(updated);
  };

  const handleUpdateItem = (id: string, updates: Partial<Assignment>) => {
    const updated = assignments.map((a) => (a.id === id ? { ...a, ...updates } : a));
    setAssignments(updated);
  };

  const handleSaveAndClose = () => {
    onSaveAssignments(course.id, assignments);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white dark:bg-[#161b26] rounded-xl shadow-2xl max-w-xl w-full border border-slate-200 dark:border-slate-800 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-[#1c2333]">
          <div className="flex items-center gap-2">
            <span
              className="text-xs font-black px-2 py-0.5 rounded uppercase tracking-wider"
              style={{
                backgroundColor: `${course.color}15`,
                color: course.color,
                border: `1px solid ${course.color}40`,
              }}
            >
              {course.code}
            </span>
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                Course Assignments & Deadlines
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                {course.name} • 10 Marks Assessment Scale
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1 rounded-lg hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 max-h-[65vh] overflow-y-auto space-y-4">
          
          {/* List of existing assignments */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider">
              <span>Tracked Assignments ({assignments.length})</span>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-normal">Closer deadlines increase Danger Score</span>
            </div>

            {assignments.length === 0 ? (
              <div className="text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-[#121620]">
                <FileText className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto mb-1.5" />
                <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No assignments tracked for {course.code}</p>
                <p className="text-[11px] text-slate-400 dark:text-slate-500">Add an upcoming lab report, problem set, or presentation below.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {assignments.map((item) => {
                  const daysLeft = getDaysLeft(item.dueDate);
                  const isUrgent = daysLeft >= 0 && daysLeft <= 4;
                  const isOverdue = daysLeft < 0;

                  return (
                    <div
                      key={item.id}
                      className={`p-3 rounded-lg border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                        isUrgent
                          ? 'bg-amber-50/80 dark:bg-amber-950/40 border-amber-300 dark:border-amber-800'
                          : isOverdue
                          ? 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-800 opacity-60'
                          : 'bg-white dark:bg-[#1c2333] border-slate-200 dark:border-slate-700 shadow-2xs'
                      }`}
                    >
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => handleUpdateItem(item.id, { title: e.target.value })}
                            className="font-bold text-xs text-slate-800 dark:text-slate-100 bg-transparent border-b border-transparent hover:border-slate-300 dark:hover:border-slate-600 focus:border-indigo-500 focus:outline-none w-full"
                          />
                        </div>

                        <div className="flex items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 flex-wrap">
                          <div className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500" />
                            <input
                              type="date"
                              value={item.dueDate}
                              onChange={(e) => handleUpdateItem(item.id, { dueDate: e.target.value })}
                              className="bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded px-1.5 py-0.5 text-xs font-mono font-medium focus:outline-none focus:border-indigo-500"
                            />
                          </div>

                          <div className="flex items-center gap-1">
                            <span className="font-semibold text-slate-600 dark:text-slate-300">Marks:</span>
                            <input
                              type="number"
                              min="1"
                              max="100"
                              value={item.maxMarks || 10}
                              onChange={(e) =>
                                handleUpdateItem(item.id, {
                                  maxMarks: Math.max(1, parseInt(e.target.value) || 10),
                                })
                              }
                              className="w-12 bg-white dark:bg-[#161b26] border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded px-1 py-0.5 text-xs font-mono font-bold text-center focus:outline-none focus:border-indigo-500"
                            />
                            <span className="text-[10px] text-slate-400 dark:text-slate-500">marks</span>
                          </div>
                        </div>
                      </div>

                      {/* Right Status Badge & Delete */}
                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono ${
                            isOverdue
                              ? 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              : isUrgent
                              ? 'bg-amber-200/80 dark:bg-amber-950/80 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800'
                              : 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800'
                          }`}
                        >
                          {isOverdue ? 'Overdue' : `${daysLeft}d left`}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 rounded transition-colors cursor-pointer"
                          title="Remove assignment"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Add New Assignment Form */}
          <form
            onSubmit={handleAddAssignment}
            className="bg-slate-50 dark:bg-[#1c2333] border border-slate-200 dark:border-slate-800 rounded-lg p-3.5 space-y-3"
          >
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide flex items-center gap-1.5">
              <Plus className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Add New Assignment</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="sm:col-span-3">
                <input
                  type="text"
                  placeholder="e.g. Lab Report on Thevenin Theorem or Assignment #2"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-[#161b26] border border-slate-300 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Due Date</label>
                <input
                  type="date"
                  value={newDueDate}
                  onChange={(e) => setNewDueDate(e.target.value)}
                  className="w-full text-xs bg-white dark:bg-[#161b26] border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 font-mono text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase">Total Marks</label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={newMaxMarks}
                  onChange={(e) => setNewMaxMarks(Math.max(1, parseInt(e.target.value) || 10))}
                  className="w-full text-xs bg-white dark:bg-[#161b26] border border-slate-300 dark:border-slate-700 rounded-md px-2 py-1 font-mono font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold py-1.5 px-3 rounded-md shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Task</span>
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Modal Footer */}
        <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-[#1c2333] flex items-center justify-between">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span>Saving will instantly update danger scores and re-plan study blocks.</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white px-3 py-1.5 rounded-md hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAndClose}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-1.5 rounded-md shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Save & Re-Plan</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
