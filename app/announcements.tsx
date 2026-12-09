import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DEMO_ANNOUNCEMENTS } from '@/lib/demoData';
import { formatDateTime } from '@/lib/validation';
import { fetchAnnouncements } from '@/services/announcementService';
import { Announcement, AnnouncementCategory } from '@/types';

const FILTER_OPTIONS: Array<'All' | AnnouncementCategory> = [
  'All',
  'Important',
  'Exam',
  'Hostel',
  'College Notice',
  'Event',
];

export default function AnnouncementsScreen() {
  const { isAdmin, isDemoMode } = useAuth();
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'All' | AnnouncementCategory>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (isDemoMode) {
      setAnnouncements(DEMO_ANNOUNCEMENTS);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const list = await fetchAnnouncements();
      setAnnouncements(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load announcements.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemoMode, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const filtered = useMemo(() => {
    if (selectedCategory === 'All') return announcements;
    return announcements.filter((a) => a.category === selectedCategory);
  }, [announcements, selectedCategory]);

  return (
    <View style={styles.container}>
      <Header
        title="Campus Announcements"
        subtitle="College notices, exams, events & hostel updates"
        showBack
        rightAction={
          isAdmin ? (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => router.push('/admin/announcements')}>
              <Ionicons name="add" size={20} color={Theme.colors.white} />
            </TouchableOpacity>
          ) : undefined
        }
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}>
        {FILTER_OPTIONS.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => setSelectedCategory(cat)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{cat}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <ScrollView
        contentContainerStyle={styles.list}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }>
        {loading ? (
          <Loading label="Fetching campus notices..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="megaphone-outline"
            title="No Notices Found"
            description="There are no announcements matching the selected category right now."
          />
        ) : (
          filtered.map((item) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.topRow}>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{item.category}</Text>
                </View>
                <Text style={styles.date}>{formatDateTime(item.created_at)}</Text>
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc}>{item.description}</Text>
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
  addBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Theme.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBar: {
    maxHeight: 54,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  filterContent: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceMuted,
  },
  chipActive: {
    backgroundColor: Theme.colors.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  chipTextActive: {
    color: Theme.colors.white,
  },
  list: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    gap: 8,
    ...Theme.shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  date: {
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  desc: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 20,
  },
});
