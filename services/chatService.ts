import { supabase } from '@/lib/supabase';
import { ChatHistoryItem } from '@/types';

export async function fetchChatHistory(userId: string): Promise<ChatHistoryItem[]> {
  const { data, error } = await supabase
    .from('chat_history')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error) throw new Error(error.message);
  return (data ?? []) as ChatHistoryItem[];
}

export async function saveChatExchange(params: {
  userId: string;
  question: string;
  answer: string;
  language: 'en' | 'te';
}): Promise<ChatHistoryItem> {
  const { data, error } = await supabase
    .from('chat_history')
    .insert({
      user_id: params.userId,
      question: params.question,
      answer: params.answer,
      language: params.language,
    })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as ChatHistoryItem;
}

export async function clearChatHistory(userId: string): Promise<void> {
  const { error } = await supabase.from('chat_history').delete().eq('user_id', userId);
  if (error) throw new Error(error.message);
}
