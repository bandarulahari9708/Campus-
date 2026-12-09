import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const VALID_CATEGORIES = [
  "Hostel",
  "Water",
  "Electricity",
  "Wi-Fi",
  "Classroom",
  "Food",
  "Cleanliness",
  "Transportation",
  "Other",
] as const;

const VALID_PRIORITIES = ["Low", "Medium", "High", "Urgent"] as const;

const ASSISTANT_SYSTEM_INSTRUCTION = `You are CampusSaathi, a friendly, accurate, and concise AI campus assistant for engineering college and hostel students.
Guidelines:
1. Help students with college life, hostel issues, reporting campus complaints, engineering subjects, exam preparation, study planning, and general academic advice.
2. Keep answers clear, practical, structured with short bullet points when helpful, and student-friendly.
3. NEVER invent official college rules, phone numbers, warden names, exam dates, fee amounts, or office timings. If official institution-specific info is not provided in the user's prompt, politely explain that it is not available in CampusSaathi and suggest checking their college portal, notice board, or administration office.
4. Support English and Telugu smoothly. If the user writes in Telugu or asks for Telugu (language = 'te'), respond in clear, natural Telugu (with common technical terms in English/Telugu as helpful). Otherwise respond in English.`;

interface ChatRequest {
  mode: "chat";
  question: string;
  language?: "en" | "te";
  history?: Array<{ question: string; answer: string }>;
}

interface ClassifyRequest {
  mode: "classify_complaint";
  title: string;
  description: string;
  location?: string;
}

type RequestBody = ChatRequest | ClassifyRequest;

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

async function callGemini(prompt: string, systemInstruction?: string, expectJson = false): Promise<string> {
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured in Supabase Edge Function secrets.");
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;

  const body: Record<string, unknown> = {
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }],
      },
    ],
    generationConfig: {
      temperature: expectJson ? 0.2 : 0.6,
      maxOutputTokens: expectJson ? 400 : 800,
      ...(expectJson ? { responseMimeType: "application/json" } : {}),
    },
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  const response = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API error (${response.status}): ${errText.slice(0, 300)}`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text || typeof text !== "string") {
    throw new Error("Gemini API returned an empty response.");
  }
  return text.trim();
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return jsonResponse({ error: "Missing Authorization header" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return jsonResponse({ error: "Unauthorized user session" }, 401);
    }

    const body = (await req.json()) as RequestBody;

    if (body.mode === "chat") {
      const question = typeof body.question === "string" ? body.question.trim() : "";
      if (question.length < 2 || question.length > 2000) {
        return jsonResponse({ error: "Question must be between 2 and 2000 characters." }, 400);
      }

      const language = body.language === "te" ? "te" : "en";
      const recentTurns = Array.isArray(body.history) ? body.history.slice(-4) : [];
      const historyContext =
        recentTurns.length > 0
          ? `Recent conversation:\n${recentTurns
              .map((t) => `Student: ${String(t.question).slice(0, 300)}\nCampusSaathi: ${String(t.answer).slice(0, 400)}`)
              .join("\n\n")}\n\n`
          : "";

      const languageInstruction =
        language === "te"
          ? "Please reply in Telugu (తెలుగు) in a friendly, simple, student-friendly tone."
          : "Please reply in English.";

      const prompt = `${historyContext}${languageInstruction}\n\nStudent Question: ${question}`;
      const answer = await callGemini(prompt, ASSISTANT_SYSTEM_INSTRUCTION, false);

      return jsonResponse({ answer, language });
    }

    if (body.mode === "classify_complaint") {
      const title = typeof body.title === "string" ? body.title.trim() : "";
      const description = typeof body.description === "string" ? body.description.trim() : "";
      const location = typeof body.location === "string" ? body.location.trim() : "";

      if (title.length < 3 || description.length < 10) {
        return jsonResponse(
          { error: "Please provide a valid title (3+ chars) and description (10+ chars)." },
          400
        );
      }

      // Fetch user's recent pending/in_progress complaints to help detect duplicates safely
      const { data: recentComplaints } = await supabase
        .from("complaints")
        .select("complaint_number, title, category, location, status")
        .eq("user_id", user.id)
        .in("status", ["pending", "in_progress"])
        .order("created_at", { ascending: false })
        .limit(8);

      const recentListText =
        recentComplaints && recentComplaints.length > 0
          ? recentComplaints
              .map((c: { complaint_number: string; category: string; location: string; status: string; title: string }) => `- [${c.complaint_number}] (${c.category}, ${c.location}, ${c.status}): ${c.title}`)
              .join("\n")
          : "None";

      const classifyPrompt = `Analyze this campus student complaint and return ONLY a JSON object with keys:
- "suggestedCategory": one of ${JSON.stringify(VALID_CATEGORIES)}
- "priority": one of ${JSON.stringify(VALID_PRIORITIES)}
- "summary": concise 1-sentence summary (max 140 chars)
- "possibleDuplicateHint": null, OR a short note naming the matching complaint_number if this looks like a duplicate of the student's recent open complaints.

Complaint Title: ${title}
Location: ${location || "Not specified"}
Description: ${description}

Student's Recent Open Complaints:
${recentListText}`;

      const rawJson = await callGemini(classifyPrompt, undefined, true);
      const parsed = JSON.parse(rawJson);

      const suggestedCategory = VALID_CATEGORIES.includes(parsed.suggestedCategory)
        ? parsed.suggestedCategory
        : "Other";
      const priority = VALID_PRIORITIES.includes(parsed.priority) ? parsed.priority : "Medium";
      const summary =
        typeof parsed.summary === "string" && parsed.summary.trim().length > 0
          ? parsed.summary.trim().slice(0, 180)
          : title.slice(0, 120);
      const possibleDuplicateHint =
        typeof parsed.possibleDuplicateHint === "string" && parsed.possibleDuplicateHint.trim().length > 0
          ? parsed.possibleDuplicateHint.trim().slice(0, 180)
          : null;

      return jsonResponse({
        suggestedCategory,
        priority,
        summary,
        possibleDuplicateHint,
        source: "gemini",
      });
    }

    return jsonResponse({ error: "Unsupported mode. Use 'chat' or 'classify_complaint'." }, 400);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected server error";
    return jsonResponse({ error: message }, 500);
  }
});
