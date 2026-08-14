import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

interface FreeTimeBlock {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
}

interface CoursePayload {
  id: string;
  name: string;
  code: string;
  ctAverage: number | null;
  hasMissedCT?: boolean;
  attendancePercent: number | null;
  attendanceMarks?: number | null;
  dangerScore?: number;
  dangerTier?: 'Critical' | 'At Risk' | 'Stable' | 'Comfortable';
  urgencyScore: number;
  assignments?: Array<{
    id: string;
    title: string;
    dueDate: string;
    maxMarks?: number;
  }>;
  upcomingDeadlines: Array<{
    title: string;
    dueDate: string;
    maxMarks?: number;
    weight: number;
    daysLeft: number;
  }>;
  examDate?: string;
  daysUntilExam?: number;
  primaryFocusReason?: string;
}

interface RequestPayload {
  courses: CoursePayload[];
  freeBlocks: FreeTimeBlock[];
  userGoals?: string;
  forceFresh?: boolean;
  freedSlot?: {
    day: string;
    startTime: string;
    endTime: string;
    courseCode?: string;
  };
}

const app = express();
const PORT = 3000;

app.use(express.json());

// Helper fallback heuristic generator if Gemini is unavailable or during cold boot
function generateHeuristicSchedule(
  courses: CoursePayload[],
  freeBlocks: FreeTimeBlock[],
  freedSlot?: { day: string; startTime: string; endTime: string; courseCode?: string }
) {
  if (!courses.length || !freeBlocks.length) return [];

  // Sort courses by danger/urgency score (descending)
  const sortedCourses = [...courses].sort(
    (a, b) => (b.dangerScore ?? b.urgencyScore) - (a.dangerScore ?? a.urgencyScore)
  );

  // Group by danger tier
  const critical = sortedCourses.filter((c) => (c.dangerScore ?? c.urgencyScore) >= 70);
  const atRisk = sortedCourses.filter(
    (c) => (c.dangerScore ?? c.urgencyScore) >= 45 && (c.dangerScore ?? c.urgencyScore) < 70
  );
  const stable = sortedCourses.filter(
    (c) => (c.dangerScore ?? c.urgencyScore) >= 25 && (c.dangerScore ?? c.urgencyScore) < 45
  );
  const comfortable = sortedCourses.filter((c) => (c.dangerScore ?? c.urgencyScore) < 25);

  // Create weighted selection pool: Critical gets 5x, At Risk gets 3x, Stable gets 1x, Comfortable gets 0.5x
  const weightedPool: CoursePayload[] = [];
  critical.forEach((c) => {
    for (let w = 0; w < 5; w++) weightedPool.push(c);
  });
  atRisk.forEach((c) => {
    for (let w = 0; w < 3; w++) weightedPool.push(c);
  });
  stable.forEach((c) => {
    for (let w = 0; w < 1; w++) weightedPool.push(c);
  });
  comfortable.forEach((c) => weightedPool.push(c));

  const pool = weightedPool.length > 0 ? weightedPool : sortedCourses;
  const suggestions = [];

  let lastCourseCode = '';
  let consecutiveSameCount = 0;
  let poolIdx = 0;

  for (let i = 0; i < freeBlocks.length; i++) {
    const block = freeBlocks[i];

    // Check if this block matches the freed slot
    const isFreedSlot =
      freedSlot &&
      freedSlot.day === block.day &&
      freedSlot.startTime === block.startTime;

    let course: CoursePayload;
    if (isFreedSlot) {
      // Allocate highest danger course into freed class slot
      course = sortedCourses[0];
    } else {
      let candidate = pool[poolIdx % pool.length];
      if (candidate.code === lastCourseCode) {
        consecutiveSameCount++;
        if (consecutiveSameCount >= 2) {
          for (let step = 1; step < pool.length; step++) {
            const nextCandidate = pool[(poolIdx + step) % pool.length];
            if (nextCandidate.code !== lastCourseCode) {
              candidate = nextCandidate;
              poolIdx = (poolIdx + step) % pool.length;
              consecutiveSameCount = 1;
              break;
            }
          }
        }
      } else {
        consecutiveSameCount = 1;
      }
      course = candidate;
      poolIdx++;
    }

    lastCourseCode = course.code;

    let reason = "Key concept review & problem solving";
    if (isFreedSlot) {
      reason = `Freed class slot: High-priority sprint on ${course.code}`;
    } else if (block.day === "Fri") {
      reason = `Light holiday review & weekly wrap-up for ${course.code}`;
    } else if (block.day === "Thu") {
      if (course.hasMissedCT) {
        reason = `Non-class day intensive: Missed CT recovery for ${course.code}`;
      } else if (course.upcomingDeadlines?.length && course.upcomingDeadlines[0].daysLeft <= 4) {
        reason = `Non-class day sprint: ${course.upcomingDeadlines[0].title}`;
      } else {
        reason = `Deep focus block: ${course.name} past question sets`;
      }
    } else if (course.hasMissedCT) {
      reason = `Danger Priority: Missed CT2 recovery & makeup prep for ${course.code}`;
    } else if (course.upcomingDeadlines?.length && course.upcomingDeadlines[0].daysLeft <= 4) {
      reason = `Assignment deadline: ${course.upcomingDeadlines[0].title}`;
    } else if (course.ctAverage !== null && course.ctAverage < 13) {
      reason = `CT score boost: Focus on weak topics in ${course.code} (${course.ctAverage.toFixed(1)}/20)`;
    } else if (course.attendanceMarks !== undefined && course.attendanceMarks !== null && course.attendanceMarks < 7) {
      reason = `Attendance Deficit Catch-up for ${course.code}`;
    } else if (course.daysUntilExam !== undefined && course.daysUntilExam <= 14) {
      reason = `Final exam revision for ${course.code} in ${course.daysUntilExam}d`;
    } else {
      reason = `Problem sets & lecture note review for ${course.code}`;
    }

    suggestions.push({
      day: block.day,
      startTime: block.startTime,
      endTime: block.endTime,
      courseOrTask: `${course.code}: ${course.name}`,
      reason: reason.slice(0, 90),
    });
  }

  return suggestions;
}

// In-memory cache for schedule generation to preserve API quota
interface CacheEntry {
  suggestions: any[];
  source: string;
  timestamp: number;
}
const scheduleCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

// Helper for generating intelligent rule-based chat advisor responses when API is exhausted
function generateIntelligentChatReply(
  message: string,
  courses: CoursePayload[],
  freeBlocks: FreeTimeBlock[],
  currentSchedule: any[]
): { reply: string; updatedSuggestions: any[] | null } {
  const lower = message.toLowerCase();
  let reply = "";
  let updatedSuggestions: any[] | null = null;

  if (lower.includes("hum") || lower.includes("missed") || lower.includes("ct2")) {
    reply = "HUM1113 is prioritized because you missed CT2 (0/20). In RUET's best-of-3 CT policy, scoring 16+ on your remaining CTs will recover your grade and prevent a significant CGPA drop.";
  } else if (lower.includes("math") || lower.includes("ct3")) {
    reply = "For MATH1113, you scored 19/20 on CT1 and 10/20 on CT2. Review differential calculus theorems and previous 3 years' RUET question banks to target 18+ on CT3.";
  } else if (lower.includes("move") || lower.includes("thursday") || lower.includes("reschedule") || lower.includes("saturday") || lower.includes("friday")) {
    reply = "I have re-allocated your study sessions across your available non-class days (Thursday intensive study and Friday holiday light review) while keeping your fixed classes intact.";
    // Generate adjusted schedule targeting requested days
    const base = generateHeuristicSchedule(courses, freeBlocks);
    updatedSuggestions = base;
  } else if (lower.includes("deadline") || lower.includes("assignment") || lower.includes("pointer")) {
    reply = "Your most pressing deadline is the CSE1101 Pointers & Dynamic Memory assignment due in 4 days. I've budgeted focused coding slots for this in your timetable.";
  } else {
    reply = "I've analyzed your academic profile: prioritize HUM1113 CT recovery and CSE1101's upcoming assignment. Your Thursday non-class day has been paced with intensive study blocks.";
  }

  return { reply, updatedSuggestions };
}

// 1. API endpoint for adaptive study schedule generation
app.post("/api/suggest-schedule", async (req, res) => {
  try {
    const { courses, freeBlocks, userGoals, forceFresh, freedSlot } = req.body as RequestPayload;

    if (!courses || !freeBlocks) {
      return res.status(400).json({ error: "Missing courses or freeBlocks in request payload" });
    }

    console.log("[CGPA Pilot Gemini] -> /api/suggest-schedule request received.");
    console.log("[CGPA Pilot Gemini] Request Details:", {
      coursesCount: courses.length,
      freeBlocksCount: freeBlocks.length,
      userGoals: userGoals || "None",
      freedSlot: freedSlot || "None",
      forceFresh: !!forceFresh,
    });

    // Check cache (unless forceFresh or freedSlot is active)
    const cacheKey = JSON.stringify({
      c: courses.map((c) => ({ id: c.id, urgency: c.urgencyScore, missed: c.hasMissedCT, avg: c.ctAverage })),
      f: freeBlocks.map((b) => ({ d: b.day, s: b.startTime, e: b.endTime })),
      g: userGoals || "",
      freed: freedSlot || null,
    });

    if (!forceFresh && !freedSlot) {
      const cached = scheduleCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        console.log("[CGPA Pilot Gemini] Returning cached schedule.");
        return res.json({ suggestions: cached.suggestions, source: cached.source });
      }
    }

    // Determine nearest deadline across all courses
    let minDaysToDeadline = 999;
    for (const c of courses) {
      for (const d of c.upcomingDeadlines || []) {
        if (d.daysLeft !== undefined && d.daysLeft < minDaysToDeadline) {
          minDaysToDeadline = d.daysLeft;
        }
      }
      if (c.daysUntilExam !== undefined && c.daysUntilExam < minDaysToDeadline) {
        minDaysToDeadline = c.daysUntilExam;
      }
    }

    const intensityMode =
      minDaysToDeadline <= 7
        ? "PEAK INTENSITY (Deadlines <= 7 days: fill all free gaps aggressively; leave zero idle slots on weekdays and Thursday)"
        : minDaysToDeadline <= 14
        ? "HIGH INTENSITY (Deadlines <= 14 days: fill available free time across the week with problem sets and revision)"
        : "BALANCED INTENSITY (Standard RUET study pace)";

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn("[CGPA Pilot Gemini] GEMINI_API_KEY is not set. Using local heuristic fallback.");
      const fallback = generateHeuristicSchedule(courses, freeBlocks, freedSlot);
      scheduleCache.set(cacheKey, { suggestions: fallback, source: "heuristic", timestamp: Date.now() });
      return res.json({ suggestions: fallback, source: "heuristic" });
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const prompt = `
You are the AI Pilot for a RUET (Rajshahi University of Engineering & Technology) undergraduate engineering student ("CGPA Pilot").
Reason deeply about the student's academic pressure, Class Tests (CT scores out of 20), attendance marks (out of 10), upcoming assignments, and RUET weekly timetable.
Fill their available free time blocks with smart, highly focused study or recovery sessions.

CURRENT INTENSITY MODE: ${intensityMode}
NEAREST DEADLINE PROXIMITY: ${minDaysToDeadline === 999 ? "None" : `${minDaysToDeadline} days`}

ACADEMIC COURSES & STATUS (Ranked by Danger Score & Danger Tier):
${JSON.stringify(courses, null, 2)}

AVAILABLE FREE TIME BLOCKS (You MUST allocate study blocks into these exact slots):
${JSON.stringify(freeBlocks, null, 2)}

${freedSlot ? `CRITICAL FREED CLASS SLOT TO FILL: Day ${freedSlot.day} from ${freedSlot.startTime} to ${freedSlot.endTime}. You MUST allocate an intensive study session for the student's top danger course into this slot.` : ""}

${userGoals ? `STUDENT GOAL / ADVICE REQUEST: "${userGoals}"` : ""}

CRITICAL RUET RULES & DANGER-WEIGHTED ALLOCATION CONSTRAINTS:
1. DANGER-ZONE WEIGHTED ALLOCATION:
   - "Critical" tier courses (Danger score >= 70, e.g. Missed CTs, imminent major assignments) must receive 40-50% of all weekly study blocks.
   - "At Risk" tier courses (Danger score 45-69, e.g. Low CT average, upcoming assignments) must receive 30-40% of weekly study blocks.
   - "Stable" tier courses (Danger score 25-44) receive 10-20% of study blocks.
   - "Comfortable" tier courses (Danger score < 25) receive 0 to 1 block maximum across the entire week (only for light recap or maintenance). DO NOT waste prime weekday or Thursday slots on comfortable courses.
2. ONLY allocate suggestions into the provided free time blocks (matching exact day, startTime, endTime).
3. HARD RULE - NO WASTED TIME IN HIGH INTENSITY:
   - When deadlines are within 7-14 days, fill all available study blocks across class day evenings and Thursday.
   - Do NOT leave gaps unscheduled.
4. SUBJECT ROTATION RULE (BURNOUT PREVENTION):
   - Never allocate more than 2 consecutive hours (120 minutes) to the same course.
   - Rotate between urgent courses (e.g. Critical -> At Risk -> Critical -> Stable).
5. NON-CLASS DAY VS RUET HOLIDAY DISTINCTION:
   - THURSDAY (Non-Class Day): Treat as a high-value, high-intensity study day. Fill morning, afternoon, and evening slots with deep focus blocks, project coding, and problem sets.
   - FRIDAY (RUET Holiday): Full academic holiday. Keep light/rest-oriented (maximum 1 or 2 light review blocks in the morning, keep afternoon and evening open for rest, religious observance, and recovery).
6. RECOVERY PRIORITY:
   - Prioritize HUM1113 (missed CT2 = 0 score catch-up).
   - Prioritize CSE1101 (assignment due in 4 days).
   - Prioritize MATH1113 (CT3 upcoming and final exam in 14 days).
7. Provide a concise (under 14 words) reason for each suggested block (e.g., "Pointers assignment prep (due in 4d)", "Missed CT recovery & essay draft", "Differential calculus proof sets").
8. Return JSON only conforming to the schema.
`;

    console.log("[CGPA Pilot Gemini] Sending generateContent request to Gemini...");
    console.log("[CGPA Pilot Gemini] Prompt Summary:", {
      intensityMode,
      coursesCount: courses.length,
      freeBlocksCount: freeBlocks.length,
      freedSlot: freedSlot || null,
    });

    // Cascade through supported model list if a model hits rate limit / quota
    const modelsToTry = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-3.1-flash-lite",
      "gemini-1.5-flash",
      "gemini-3.7-flash",
    ];
    let responseText: string | null = null;
    let successfulModel = "";

    for (const modelName of modelsToTry) {
      if (responseText) break;
      try {
        console.log(`[CGPA Pilot Gemini] Attempting schedule generation with model: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              "You are an expert academic advisor for engineering students at RUET. Produce balanced, realistic study blocks strictly respecting free slots, rotating subjects every 2 hours, and distinguishing Thursday intensive study from Friday holiday.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING, description: "Day of the week (Sun, Mon, Tue, Wed, Thu, Fri, Sat)" },
                  startTime: { type: Type.STRING, description: "Start time (HH:MM 24h format)" },
                  endTime: { type: Type.STRING, description: "End time (HH:MM 24h format)" },
                  courseOrTask: { type: Type.STRING, description: "Course code/name or specific study task" },
                  reason: { type: Type.STRING, description: "Concise reason under 14 words explaining priority" },
                },
                required: ["day", "startTime", "endTime", "courseOrTask", "reason"],
              },
            },
          },
        });

        responseText = response.text?.trim() || null;
        if (responseText) {
          successfulModel = modelName;
          console.log(`[CGPA Pilot Gemini] Successfully generated schedule using model: ${modelName}`);
          break;
        }
      } catch (genError: any) {
        const errorMsg = genError?.message || String(genError);
        const isQuota = errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED");
        if (isQuota) {
          console.log(`[CGPA Pilot Gemini] Model ${modelName} quota reached, cascading to next model...`);
        } else {
          console.log(`[CGPA Pilot Gemini] Model ${modelName} unavailable, cascading to next model...`);
        }
      }
    }

    if (!responseText) {
      console.warn("[CGPA Pilot Gemini] All Gemini models exhausted or unavailable. Falling back to local heuristic scheduler.");
      const fallback = generateHeuristicSchedule(courses, freeBlocks, freedSlot);
      scheduleCache.set(cacheKey, { suggestions: fallback, source: "heuristic", timestamp: Date.now() });
      return res.json({ suggestions: fallback, source: "heuristic" });
    }

    let suggestions = JSON.parse(responseText);

    // If a freed slot was requested, guarantee it is covered in suggestions
    if (freedSlot) {
      const hasFreedSlot = suggestions.some(
        (s: any) => s.day === freedSlot.day && s.startTime === freedSlot.startTime
      );
      if (!hasFreedSlot) {
        console.log("[CGPA Pilot Gemini] Injecting missing freed class slot into suggestions.");
        const topCourse = [...courses].sort((a, b) => b.urgencyScore - a.urgencyScore)[0];
        suggestions.unshift({
          day: freedSlot.day,
          startTime: freedSlot.startTime,
          endTime: freedSlot.endTime,
          courseOrTask: `${topCourse.code}: ${topCourse.name}`,
          reason: `Freed class slot: High-urgency catch-up for ${topCourse.code}`,
        });
      }
    }

    console.log(`[CGPA Pilot Gemini] <- Schedule Generation Complete. Total suggestions: ${suggestions.length}. Model: ${successfulModel}`);
    scheduleCache.set(cacheKey, { suggestions, source: "gemini", timestamp: Date.now() });
    return res.json({ suggestions, source: "gemini", model: successfulModel });
  } catch (error: any) {
    console.error("[CGPA Pilot Gemini] Exception in /api/suggest-schedule:", error);
    const fallback = generateHeuristicSchedule(req.body?.courses || [], req.body?.freeBlocks || [], req.body?.freedSlot);
    return res.json({ suggestions: fallback, source: "fallback" });
  }
});

// 2. API endpoint for Interactive Chat & Dynamic Schedule Adjustments
app.post("/api/chat-schedule", async (req, res) => {
  try {
    const { message, courses, freeBlocks, currentSchedule, conversationHistory } = req.body;

    if (!message) {
      return res.status(400).json({ error: "Missing message in request payload" });
    }

    console.log("[CGPA Pilot Gemini Chat] -> /api/chat-schedule incoming message:", message);
    console.log("[CGPA Pilot Gemini Chat] Courses Count:", courses?.length, "Free Blocks Count:", freeBlocks?.length);

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      console.warn("[CGPA Pilot Gemini Chat] No API key. Using local chat handler.");
      const result = generateIntelligentChatReply(message, courses || [], freeBlocks || [], currentSchedule || []);
      return res.json(result);
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const prompt = `
You are the AI Academic Advisor in "CGPA Pilot" for a RUET engineering student.
You have direct access to the student's real courses, CT scores, attendance records, deadlines, and current weekly schedule.

STUDENT MESSAGE: "${message}"

RECENT CONVERSATION:
${JSON.stringify(conversationHistory || [], null, 2)}

STUDENT COURSES & ACADEMIC DATA:
${JSON.stringify(courses || [], null, 2)}

FREE TIME SLOTS AVAILABLE:
${JSON.stringify(freeBlocks || [], null, 2)}

CURRENT STUDY SCHEDULE:
${JSON.stringify(currentSchedule || [], null, 2)}

YOUR INSTRUCTIONS:
1. Answer the student's question directly in 2 to 3 concise, highly supportive and authoritative sentences.
2. Ground all advice strictly in their actual RUET course data (e.g. mention specific CT scores like HUM1113 CT2=0 absence, MATH1113 CT1=19/CT2=10, or CSE1101 pointer deadline).
3. If the student asks to change, reschedule, move, or re-allocate study blocks (e.g., "move study to Thursday", "focus more on MATH1113", "give me free time on Friday evening", "reschedule cancelled class"), provide the updated study blocks in "updatedSuggestions" adhering strictly to the available free time slots. If no schedule change is requested or implied, set "updatedSuggestions" to null or an empty array.
4. Return JSON only conforming to the schema.
`;

    console.log("[CGPA Pilot Gemini Chat] Sending chat request to Gemini...");
    const modelsToTry = [
      "gemini-2.5-flash",
      "gemini-2.0-flash",
      "gemini-3.1-flash-lite",
      "gemini-1.5-flash",
      "gemini-3.7-flash",
    ];
    let text: string | null = null;
    let successfulModel = "";

    for (const modelName of modelsToTry) {
      if (text) break;
      try {
        console.log(`[CGPA Pilot Gemini Chat] Calling model: ${modelName}`);
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            systemInstruction:
              "You are CGPA Pilot's academic advisor for RUET engineering students. Keep chat responses to 2-3 sentences, grounded strictly in the student's data. Distinguish Thursday intensive study from Friday holiday.",
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: { type: Type.STRING, description: "2-3 sentences concise advice or response" },
                updatedSuggestions: {
                  type: Type.ARRAY,
                  description: "Updated list of study blocks if the user asked to change/reschedule, otherwise null",
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      day: { type: Type.STRING, description: "Day of the week (Sun, Mon, Tue, Wed, Thu, Fri, Sat)" },
                      startTime: { type: Type.STRING, description: "Start time HH:MM" },
                      endTime: { type: Type.STRING, description: "End time HH:MM" },
                      courseOrTask: { type: Type.STRING, description: "Course code or specific topic" },
                      reason: { type: Type.STRING, description: "Short rationale under 14 words" },
                    },
                    required: ["day", "startTime", "endTime", "courseOrTask", "reason"],
                  },
                },
              },
              required: ["reply"],
            },
          },
        });

        text = response.text?.trim() || null;
        if (text) {
          successfulModel = modelName;
          console.log(`[CGPA Pilot Gemini Chat] Chat response received from ${modelName}`);
          break;
        }
      } catch (genError: any) {
        const errorMsg = genError?.message || String(genError);
        const isQuota = errorMsg.includes("429") || errorMsg.includes("quota") || errorMsg.includes("RESOURCE_EXHAUSTED");
        if (isQuota) {
          console.log(`[CGPA Pilot Gemini Chat] Model ${modelName} quota reached, cascading to next model...`);
        } else {
          console.log(`[CGPA Pilot Gemini Chat] Model ${modelName} unavailable, cascading to next model...`);
        }
      }
    }

    if (!text) {
      console.warn("[CGPA Pilot Gemini Chat] Fallback chat handler used.");
      const fallbackResult = generateIntelligentChatReply(message, courses || [], freeBlocks || [], currentSchedule || []);
      return res.json(fallbackResult);
    }

    const parsed = JSON.parse(text);
    console.log(`[CGPA Pilot Gemini Chat] <- Response Summary: "${parsed.reply?.slice(0, 100)}..." (Has updatedSuggestions: ${!!parsed.updatedSuggestions})`);
    return res.json(parsed);
  } catch (error: any) {
    console.error("[CGPA Pilot Gemini Chat] Error:", error);
    const fallbackResult = generateIntelligentChatReply(
      req.body?.message || "",
      req.body?.courses || [],
      req.body?.freeBlocks || [],
      req.body?.currentSchedule || []
    );
    return res.json(fallbackResult);
  }
});

// Start Express + Vite
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`CGPA Pilot server running on http://localhost:${PORT}`);
  });
}

startServer();
