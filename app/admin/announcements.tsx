import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatDateTime } from '@/lib/validation';
import {
  createAnnouncementAdmin,
  deleteAnnouncementAdmin,
  fetchAnnouncements,
} from '@/services/announcementService';
import { Announcement, AnnouncementCategory } from '@/types';

const CATEGORIES: AnnouncementCategory[] = [
  'College Notice',
  'Exam',
  'Event',
  'Hostel',
  'Important',
];

export default function AdminAnnouncementsScreen() {
  const { user, isAdmin, isLoading } = useAuth();
  const { showToast } = useToast();

  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<AnnouncementCategory>('College Notice');
  const [publishing, setPublishing] = useState(false);

  const loadList = useCallback(async () => {
    try {
      const list = await fetchAnnouncements();
      setAnnouncements(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load announcements.', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useFocusEffect(
    useCallback(() => {
      loadList();
    }, [loadList])
  );

  const handlePublish = async () => {
    if (!user) return;
    if (title.trim().length < 3 || description.trim().length < 5) {
      showToast('Enter a title (3+ chars) and description (5+ chars).', 'error');
      return;
    }

    try {
      setPublishing(true);
      const created = await createAnnouncementAdmin({
        userId: user.id,
        title,
        description,
        category,
      });
      setAnnouncements((prev) => [created, ...prev]);
      setTitle('');
      setDescription('');
      showToast('Announcement published to all students!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleDelete = (item: Announcement) => {
    Alert.alert('Delete Notice', `Delete "${item.title}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAnnouncementAdmin(item.id);
            setAnnouncements((prev) => prev.filter((a) => a.id !== item.id));
            showToast('Announcement removed.', 'info');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Delete failed.', 'error');
          }
        },
      },
    ]);
  };

  if (isLoading) return <Loading fullScreen />;
  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <Header title="Admin Announcements" showBack />
        <View style={styles.pad}>
          <EmptyState
            icon="lock-closed-outline"
            title="Access Denied"
            description="Only administrators can publish announcements."
            actionLabel="Go Back"
            onAction={() => router.replace('/(tabs)/home')}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Header
        title="Publish Announcements"
        subtitle="Broadcast updates to the campus"
        showBack
      />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.formCard}>
          <Text style={styles.sectionTitle}>New Notice</Text>
          <TextInput
            style={styles.input}
            placeholder="Announcement title"
            value={title}
            onChangeText={setTitle}
          />
          <View style={styles.chipGrid}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                onPress={() => setCategory(cat)}
                style={[styles.chip, category === cat && styles.chipSelected]}>
                <Text style={[styles.chipText, category === cat && styles.chipTextSelected]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Write the official notice details..."
            multiline
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
          />
          <Button title="Publish Announcement" onPress={handlePublish} loading={publishing} />
        </View>

        <Text style={styles.sectionTitle}>Published Notices ({announcements.length})</Text>
        {loading ? (
          <Loading label="Loading notices..." />
        ) : (
          announcements.map((item) => (
            <View key={item.id} style={styles.noticeCard}>
              <View style={styles.noticeTop}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.category}</Text>
                </View>
                <TouchableOpacity onPress={() => handleDelete(item)}>
                  <Ionicons name="trash-outline" size={18} color={Theme.colors.error} />
                </TouchableOpacity>
              </View>
              <Text style={styles.noticeTitle}>{item.title}</Text>
              <Text style={styles.noticeDesc}>{item.description}</Text>
              <Text style={styles.noticeDate}>{formatDateTime(item.created_at)}</Text>
            </View>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  pad: {
    padding: 16,
  },
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 36,
  },
  formCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    gap: 12,
    ...Theme.shadow.card,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  input: {
    minHeight: 46,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
  textArea: {
    minHeight: 92,
    paddingTop: 12,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceMuted,
  },
  chipSelected: {
    backgroundColor: Theme.colors.primarySoft,
    borderWidth: 1,
    borderColor: Theme.colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  chipTextSelected: {
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  noticeCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
    gap: 6,
  },
  noticeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  noticeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  noticeDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  noticeDate: {
    fontSize: 11,
    color: Theme.colors.textMuted,
  },
});
