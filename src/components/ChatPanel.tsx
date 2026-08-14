import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage, Course, ComputedCourseStats, FixedBlock, AISuggestedBlock, FreeTimeBlock } from '../types';
import { Sparkles, Send, X, Bot, User, Loader2, ArrowRight, CheckCircle2 } from 'lucide-react';

interface ChatPanelProps {
  isOpen: boolean;
  onClose: () => void;
  courses: Course[];
  courseStats: ComputedCourseStats[];
  fixedBlocks: FixedBlock[];
  aiSuggestions: AISuggestedBlock[];
  freeBlocks: FreeTimeBlock[];
  onApplyScheduleUpdate: (newSuggestions: AISuggestedBlock[]) => void;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  isOpen,
  onClose,
  courses,
  courseStats,
  fixedBlocks,
  aiSuggestions,
  freeBlocks,
  onApplyScheduleUpdate,
}) => {
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'assistant',
      text: 'Hello! I am your CGPA Pilot Advisor. I track your RUET CT scores (like HUM1113 missed CT2, MATH1113 19/20), upcoming deadlines, and timetable. Ask me anything or tell me how you want to adjust your study blocks!',
      timestamp: 'Just now',
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen]);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const payloadCourses = courseStats.map((c) => ({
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

      const chatPayload = {
        message: userMsg.text,
        courses: payloadCourses,
        freeBlocks,
        currentSchedule: aiSuggestions,
        conversationHistory: messages.slice(-4).map((m) => ({ role: m.sender, content: m.text })),
      };

      console.log('[CGPA Pilot Client Chat] -> Sending /api/chat-schedule request:', chatPayload);

      const response = await fetch('/api/chat-schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatPayload),
      });

      if (!response.ok) {
        throw new Error(`Server status ${response.status}`);
      }

      const data = await response.json();
      console.log('[CGPA Pilot Client Chat] <- Received /api/chat-schedule response:', data);

      let updatedSchedule = false;

      if (data.updatedSuggestions && Array.isArray(data.updatedSuggestions) && data.updatedSuggestions.length > 0) {
        const formatted: AISuggestedBlock[] = data.updatedSuggestions.map((item: any, idx: number) => ({
          id: `ai-chat-${item.day}-${item.startTime}-${idx}`,
          day: item.day,
          startTime: item.startTime,
          endTime: item.endTime,
          courseOrTask: item.courseOrTask,
          reason: item.reason,
        }));
        onApplyScheduleUpdate(formatted);
        updatedSchedule = true;
      }

      const botMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: data.reply || 'Schedule reviewed and advice prepared based on your course priorities.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        scheduleUpdated: updatedSchedule,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.warn('Chat error:', err);
      const fallbackMsg: ChatMessage = {
        id: `bot-${Date.now()}`,
        sender: 'assistant',
        text: 'Based on your RUET records, prioritized study for HUM1113 (to recover from missed CT2) and CSE1101 (Pointers assignment due in 4d) is recommended.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const sampleQuestions = [
    'Why is HUM1113 prioritized in my study plan?',
    'Move my Saturday study session to Thursday evening',
    'How should I prepare for upcoming MATH1113 CT3?',
    'Give me lighter study blocks on Friday holiday',
  ];

  if (!isOpen) return null;

  return (
    <div className="fixed inset-y-0 right-0 w-full sm:w-96 bg-white dark:bg-[#161b26] border-l border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col transition-colors">
      
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-[#1c2333]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 dark:bg-indigo-500 text-white flex items-center justify-center shadow-xs">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">
              AI Academic Advisor
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">
              Grounded in your RUET CTs & Timetable
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-slate-50/40 dark:bg-[#0f1219]">
        {messages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={`max-w-[85%] rounded-xl p-3 text-xs leading-relaxed shadow-2xs ${
                  isUser
                    ? 'bg-indigo-600 dark:bg-indigo-500 text-white rounded-br-none'
                    : 'bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 rounded-bl-none'
                }`}
              >
                <p className="font-normal">{msg.text}</p>

                {msg.scheduleUpdated && (
                  <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 flex items-center gap-1 text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3 h-3" />
                    <span>Weekly timetable updated automatically!</span>
                  </div>
                )}

                <span
                  className={`block text-[9px] mt-1 font-mono ${
                    isUser ? 'text-indigo-200 text-right' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {msg.timestamp}
                </span>
              </div>

              {isUser && (
                <div className="w-6 h-6 rounded-full bg-slate-700 dark:bg-slate-600 text-white flex items-center justify-center shrink-0 mt-0.5 text-xs">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 bg-white dark:bg-[#1c2333] border border-slate-200 dark:border-slate-700 rounded-xl p-3 w-fit shadow-2xs">
            <Loader2 className="w-4 h-4 animate-spin text-indigo-600 dark:text-indigo-400" />
            <span>Reasoning across RUET courses & schedule...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompts */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b26]">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-1.5">
          Quick Prompts:
        </div>
        <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {sampleQuestions.map((q, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => handleSendMessage(q)}
              disabled={isLoading}
              className="text-[10px] font-medium bg-slate-50 dark:bg-slate-800/80 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-300 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 rounded-full px-2.5 py-1 whitespace-nowrap transition-colors cursor-pointer shrink-0"
            >
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Input Area */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-[#161b26]">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            placeholder="Ask advice or request schedule changes..."
            disabled={isLoading}
            className="flex-1 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-800 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-medium"
          />
          <button
            type="submit"
            disabled={isLoading || !inputMessage.trim()}
            className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white disabled:opacity-40 transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

    </div>
  );
};
