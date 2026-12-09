import { supabase } from '@/lib/supabase';
import {
  AIClassificationResult,
  ChatHistoryItem,
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
} from '@/types';

/**
 * Local deterministic fallback used ONLY if the Supabase Edge Function / Gemini API is unreachable,
 * so complaint classification still assists the student gracefully without silent failure.
 */
function localComplaintHeuristic(
  title: string,
  description: string,
  existingComplaints: Complaint[]
): AIClassificationResult {
  const text = `${title} ${description}`.toLowerCase();

  let suggestedCategory: ComplaintCategory = 'Other';
  if (/water|tap|pipe|leak|drinking|tank|washroom|bathroom/.test(text)) {
    suggestedCategory = 'Water';
  } else if (/wifi|wi-fi|internet|network|router|signal|lan/.test(text)) {
    suggestedCategory = 'Wi-Fi';
  } else if (/power|electric|fan|light|ac|switch|socket|short circuit|voltage|blackout/.test(text)) {
    suggestedCategory = 'Electricity';
  } else if (/food|mess|canteen|breakfast|lunch|dinner|meal|hygiene/.test(text)) {
    suggestedCategory = 'Food';
  } else if (/clean|dirty|garbage|dust|sweeping|sanitation|smell/.test(text)) {
    suggestedCategory = 'Cleanliness';
  } else if (/bus|transport|shuttle|driver|route/.test(text)) {
    suggestedCategory = 'Transportation';
  } else if (/class|bench|projector|board|lab|desk|chair|lecture/.test(text)) {
    suggestedCategory = 'Classroom';
  } else if (/hostel|room|warden|bed|door|lock|block/.test(text)) {
    suggestedCategory = 'Hostel';
  }

  let priority: ComplaintPriority = 'Medium';
  if (/short circuit|spark|fire|flood|no water|emergency|urgent|shock|unsafe|broken lock/.test(text)) {
    priority = 'Urgent';
  } else if (/not working|outage|since yesterday|days|broken|leaking|no power/.test(text)) {
    priority = 'High';
  } else if (/minor|slow|request|suggestion/.test(text)) {
    priority = 'Low';
  }

  const titleWords = title
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);
  const possibleMatch = existingComplaints.find(
    (c) =>
      c.status !== 'resolved' &&
      c.category === suggestedCategory &&
      titleWords.some((w) => c.title.toLowerCase().includes(w))
  );

  return {
    suggestedCategory,
    priority,
    summary: `${suggestedCategory} issue: ${title.trim().slice(0, 110)}`,
    possibleDuplicateHint: possibleMatch
      ? `Similar open ticket found: ${possibleMatch.complaint_number} (${possibleMatch.title})`
      : null,
    source: 'local-fallback',
  };
}

export async function askCampusAssistant(params: {
  question: string;
  language: 'en' | 'te';
  history: Pick<ChatHistoryItem, 'question' | 'answer'>[];
}): Promise<{ answer: string; language: 'en' | 'te' }> {
  const { data, error } = await supabase.functions.invoke('campus-assistant', {
    body: {
      mode: 'chat',
      question: params.question,
      language: params.language,
      history: params.history.slice(-4),
    },
  });

  if (error) {
    throw new Error(error.message || 'Could not reach the CampusSaathi AI service.');
  }

  if (!data?.answer) {
    throw new Error(data?.error || 'AI assistant returned an empty answer.');
  }

  return {
    answer: data.answer,
    language: data.language === 'te' ? 'te' : 'en',
  };
}

export async function classifyComplaintWithAI(params: {
  title: string;
  description: string;
  location: string;
  existingComplaints?: Complaint[];
}): Promise<AIClassificationResult> {
  try {
    const { data, error } = await supabase.functions.invoke('campus-assistant', {
      body: {
        mode: 'classify_complaint',
        title: params.title,
        description: params.description,
        location: params.location,
      },
    });

    if (error || !data?.suggestedCategory) {
      return localComplaintHeuristic(
        params.title,
        params.description,
        params.existingComplaints ?? []
      );
    }

    return {
      suggestedCategory: data.suggestedCategory,
      priority: data.priority ?? 'Medium',
      summary: data.summary ?? params.title,
      possibleDuplicateHint: data.possibleDuplicateHint ?? null,
      source: 'gemini',
    };
  } catch {
    return localComplaintHeuristic(
      params.title,
      params.description,
      params.existingComplaints ?? []
    );
  }
}
