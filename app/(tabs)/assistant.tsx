import { Ionicons } from '@expo/vector-icons';
import React, { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { ChatMessage } from '@/components/ChatMessage';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { askCampusAssistant } from '@/lib/gemini';
import { formatDateTime } from '@/lib/validation';
import { clearChatHistory, fetchChatHistory, saveChatExchange } from '@/services/chatService';
import { ChatHistoryItem } from '@/types';

const EXAMPLE_QUESTIONS = [
  'How can I report a hostel water problem?',
  'Explain data structures in simple words.',
  'What is effective communication?',
  'How can I prepare for engineering exams?',
  'How do I contact college administration?',
];

export default function AssistantScreen() {
  const { user, isDemoMode } = useAuth();
  const { showToast } = useToast();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [language, setLanguage] = useState<'en' | 'te'>('en');
  const [history, setHistory] = useState<ChatHistoryItem[]>([]);
  const [question, setQuestion] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const loadHistory = useCallback(async () => {
    if (isDemoMode) {
      setHistory([]);
      setInitialLoading(false);
      return;
    }
    if (!user) return;
    try {
      const items = await fetchChatHistory(user.id);
      setHistory(items);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load chat history.', 'error');
    } finally {
      setInitialLoading(false);
    }
  }, [isDemoMode, showToast, user]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleSend = async (promptOverride?: string) => {
    const text = (promptOverride ?? question).trim();
    if (text.length < 2) {
      showToast('Please type a question first.', 'warning');
      return;
    }

    if (!promptOverride) setQuestion('');

    if (isDemoMode || !user) {
      const demoAnswer =
        language === 'te'
          ? 'ఇది డెమో మోడ్ సమాధానం: క్యాంపస్ ఫిర్యాదుల కోసం Complaints ట్యాబ్‌ను ఉపయోగించండి. పూర్తి Gemini AI సమాధానాల కోసం దయచేసి మీ స్టూడెంట్ ఖాతాతో Login చేయండి.'
          : 'Demo Mode preview: Use the Complaints tab to report hostel, water, Wi-Fi, or classroom issues with AI categorization, and check Study Notes for PDFs. Sign in with your student account for live Gemini AI responses and saved chat history.';
      setHistory((prev) => [
        ...prev,
        {
          id: `demo-chat-${Date.now()}`,
          user_id: 'demo-student',
          question: text,
          answer: demoAnswer,
          language,
          created_at: new Date().toISOString(),
        },
      ]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
      return;
    }

    const optimisticId = `temp-${Date.now()}`;
    const optimisticItem: ChatHistoryItem = {
      id: optimisticId,
      user_id: user.id,
      question: text,
      answer: 'Thinking...',
      language,
      created_at: new Date().toISOString(),
    };

    setHistory((prev) => [...prev, optimisticItem]);
    setSending(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      const { answer } = await askCampusAssistant({
        question: text,
        language,
        history: history.map((h) => ({ question: h.question, answer: h.answer })),
      });

      const saved = await saveChatExchange({
        userId: user.id,
        question: text,
        answer,
        language,
      });

      setHistory((prev) => prev.map((item) => (item.id === optimisticId ? saved : item)));
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    } catch (err) {
      setHistory((prev) => prev.filter((item) => item.id !== optimisticId));
      if (!promptOverride) setQuestion(text);
      showToast(
        err instanceof Error
          ? err.message
          : 'AI Assistant could not respond right now. Please try again.',
        'error'
      );
    } finally {
      setSending(false);
    }
  };

  const handleClear = () => {
    if (history.length === 0) return;
    if (isDemoMode || !user) {
      setHistory([]);
      showToast('Demo conversation cleared.', 'info');
      return;
    }
    Alert.alert('Clear Conversation', 'Delete your saved CampusSaathi AI chat history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          try {
            await clearChatHistory(user.id);
            setHistory([]);
            showToast('Conversation cleared.', 'info');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to clear chat.', 'error');
          }
        },
      },
    ]);
  };

  return (
    <View style={styles.container}>
      <Header
        title="AI Campus Assistant"
        subtitle={language === 'te' ? 'Gemini AI • English & తెలుగు' : 'Powered by Gemini AI'}
        rightAction={
          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => setLanguage((prev) => (prev === 'en' ? 'te' : 'en'))}
              style={styles.langPill}>
              <Ionicons name="language" size={14} color={Theme.colors.primary} />
              <Text style={styles.langText}>{language === 'en' ? 'EN' : 'తెలుగు'}</Text>
            </TouchableOpacity>
            {history.length > 0 ? (
              <TouchableOpacity onPress={handleClear} style={styles.clearBtn}>
                <Ionicons name="trash-outline" size={18} color={Theme.colors.error} />
              </TouchableOpacity>
            ) : null}
          </View>
        }
      />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={80}>
        {initialLoading ? (
          <Loading fullScreen label="Loading conversation..." />
        ) : (
          <ScrollView
            ref={scrollRef}
            style={styles.chatArea}
            contentContainerStyle={styles.chatContent}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}>
            {history.length === 0 ? (
              <View style={styles.welcomeBox}>
                <View style={styles.botBadge}>
                  <Ionicons name="sparkles" size={24} color={Theme.colors.primary} />
                </View>
                <Text style={styles.welcomeTitle}>Namaste! I am CampusSaathi AI</Text>
                <Text style={styles.welcomeDesc}>
                  Ask me about hostel issues, engineering subjects, exam prep, study schedules, or
                  campus guidance in English or Telugu.
                </Text>
                <Text style={styles.promptHeading}>Try asking:</Text>
                <View style={styles.promptsWrap}>
                  {EXAMPLE_QUESTIONS.map((q) => (
                    <TouchableOpacity
                      key={q}
                      style={styles.promptChip}
                      onPress={() => handleSend(q)}
                      disabled={sending}>
                      <Text style={styles.promptText}>{q}</Text>
                      <Ionicons name="arrow-forward" size={14} color={Theme.colors.primary} />
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              history.map((item) => (
                <React.Fragment key={item.id}>
                  <ChatMessage
                    role="user"
                    text={item.question}
                    timestamp={formatDateTime(item.created_at)}
                  />
                  <ChatMessage role="assistant" text={item.answer} />
                </React.Fragment>
              ))
            )}
          </ScrollView>
        )}

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder={
              language === 'te'
                ? 'తెలుగు లేదా ఇంగ్లీష్‌లో అడగండి...'
                : 'Ask CampusSaathi anything...'
            }
            placeholderTextColor={Theme.colors.textMuted}
            value={question}
            onChangeText={setQuestion}
            multiline
            maxLength={2000}
          />
          <TouchableOpacity
            onPress={() => handleSend()}
            disabled={sending || question.trim().length < 2}
            style={[
              styles.sendBtn,
              (sending || question.trim().length < 2) && styles.sendBtnDisabled,
            ]}>
            {sending ? (
              <ActivityIndicator size="small" color={Theme.colors.white} />
            ) : (
              <Ionicons name="send" size={18} color={Theme.colors.white} />
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  flex: {
    flex: 1,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
  },
  langText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  clearBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Theme.colors.errorSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatArea: {
    flex: 1,
  },
  chatContent: {
    padding: 16,
    paddingBottom: 20,
  },
  welcomeBox: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 18,
    gap: 10,
    ...Theme.shadow.card,
  },
  botBadge: {
    width: 48,
    height: 48,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.secondary,
  },
  welcomeDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 19,
  },
  promptHeading: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.secondary,
    marginTop: 4,
  },
  promptsWrap: {
    gap: 8,
  },
  promptChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Theme.colors.primarySoft,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  promptText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    padding: 12,
    backgroundColor: Theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 110,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.45,
  },
});
