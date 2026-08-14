import React, { useState } from 'react';
import { AllocationCheckResult } from '../utils/allocationChecker';
import { ChevronDown, ChevronUp, ShieldAlert, CheckCircle2, RefreshCw, Cpu, Activity, Info } from 'lucide-react';

interface DebugAllocationPanelProps {
  allocationResult: AllocationCheckResult | null;
  aiSource: 'gemini' | 'heuristic' | 'fallback';
  onForceReplan?: () => void;
}

export const DebugAllocationPanel: React.FC<DebugAllocationPanelProps> = ({
  allocationResult,
  aiSource,
  onForceReplan,
}) => {
  const [isOpen, setIsOpen] = useState(true); // default open so user easily sees verification on load

  if (!allocationResult || allocationResult.verifications.length === 0) {
    return null;
  }

  const { verifications, wasRebalanced, totalStudyBlocks, timestamp, summaryNote } = allocationResult;

  return (
    <div className="mt-6 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-[#161b26] shadow-xs overflow-hidden transition-colors">
      {/* Panel Header & Toggle */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className="px-4 py-3 bg-slate-50/80 dark:bg-[#1c2333]/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between cursor-pointer hover:bg-slate-100/80 dark:hover:bg-[#1c2333] transition-colors"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="w-6 h-6 rounded-md bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 flex items-center justify-center font-mono text-xs font-black">
            <Activity className="w-3.5 h-3.5" />
          </div>

          <div className="flex items-center gap-2">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              Debug: Allocation Check
            </h3>
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
              ({totalStudyBlocks} study blocks allocated • updated {timestamp})
            </span>
          </div>

          {wasRebalanced ? (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 flex items-center gap-1">
              <RefreshCw className="w-3 h-3 text-amber-600 dark:text-amber-400" />
              <span>Enforced Monotonic Danger Allocation (Rebalanced)</span>
            </span>
          ) : (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
              <span>Monotonically Non-Increasing by Danger Rank</span>
            </span>
          )}

          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800/60 flex items-center gap-1 font-mono">
            <Cpu className="w-3 h-3 text-indigo-500" />
            <span>Source: {aiSource}</span>
          </span>
        </div>

        <div className="flex items-center gap-2 text-slate-400 dark:text-slate-500">
          <span className="text-[11px] font-medium hidden sm:inline text-slate-500 dark:text-slate-400">
            {isOpen ? 'Collapse' : 'Expand verification table'}
          </span>
          {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </div>
      </div>

      {/* Expanded Table Content */}
      {isOpen && (
        <div className="p-4 space-y-3.5 bg-white dark:bg-[#161b26]">
          {/* Note Banner */}
          <div className="flex items-start gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-[#1c2333]/50 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300">
            <Info className="w-4 h-4 text-indigo-500 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Live Danger Rank vs Study Block Allocation Verification:
              </p>
              <p className="text-slate-500 dark:text-slate-400 mt-0.5">{summaryNote}</p>
            </div>
          </div>

          {/* Allocation Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                  <th className="py-2 px-2">Danger Rank</th>
                  <th className="py-2 px-2">Course Code & Name</th>
                  <th className="py-2 px-2">Danger Score</th>
                  <th className="py-2 px-2">Danger Tier</th>
                  <th className="py-2 px-2 text-center">Raw Gemini Blocks</th>
                  <th className="py-2 px-2 text-center">Final Allocated Blocks</th>
                  <th className="py-2 px-2">Share of Total Time</th>
                  <th className="py-2 px-2 text-right">Verification Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {verifications.map((item, idx) => {
                  let tierStyle = 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300';
                  if (item.dangerTier === 'Critical') {
                    tierStyle = 'bg-rose-100 text-rose-800 dark:bg-rose-950/80 dark:text-rose-300 font-bold border border-rose-200 dark:border-rose-800';
                  } else if (item.dangerTier === 'At Risk') {
                    tierStyle = 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300 font-semibold border border-amber-200 dark:border-amber-800';
                  } else if (item.dangerTier === 'Stable') {
                    tierStyle = 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800/60';
                  } else {
                    tierStyle = 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60';
                  }

                  return (
                    <tr
                      key={item.courseCode}
                      className="hover:bg-slate-50/80 dark:hover:bg-[#1c2333]/40 transition-colors"
                    >
                      <td className="py-2.5 px-2 font-mono font-bold text-slate-500 dark:text-slate-400">
                        #{idx + 1}
                      </td>

                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                            {item.courseCode}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 truncate max-w-[150px] sm:max-w-[200px]">
                            {item.courseName}
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 font-mono font-bold text-slate-800 dark:text-slate-200">
                        {item.dangerScore}/100
                      </td>

                      <td className="py-2.5 px-2">
                        <span className={`text-[10px] px-2 py-0.5 rounded uppercase tracking-wider ${tierStyle}`}>
                          {item.dangerTier}
                        </span>
                      </td>

                      <td className="py-2.5 px-2 text-center font-mono font-semibold text-slate-600 dark:text-slate-400">
                        {item.rawGeminiCount}
                      </td>

                      <td className="py-2.5 px-2 text-center">
                        <span className="font-mono font-black text-sm text-indigo-600 dark:text-indigo-400 px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800">
                          {item.finalCount}
                        </span>
                      </td>

                      <td className="py-2.5 px-2">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 bg-slate-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden max-w-[100px]">
                            <div
                              className={`h-full rounded-full ${
                                item.dangerTier === 'Critical'
                                  ? 'bg-rose-500'
                                  : item.dangerTier === 'At Risk'
                                  ? 'bg-amber-500'
                                  : item.dangerTier === 'Stable'
                                  ? 'bg-blue-500'
                                  : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(5, item.pctOfTotal)}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {item.pctOfTotal}%
                          </span>
                        </div>
                      </td>

                      <td className="py-2.5 px-2 text-right font-medium">
                        {item.status === 'Rebalanced' ? (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                            ⚡ Rebalanced
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                            ✓ Natural Match
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer Controls */}
          {onForceReplan && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={onForceReplan}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Re-run Allocation Verification</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
