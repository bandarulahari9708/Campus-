import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Image,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ComplaintCard } from '@/components/ComplaintCard';
import { EmptyState } from '@/components/EmptyState';
import { Loading } from '@/components/Loading';
import { StatCard } from '@/components/StatCard';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DEMO_ANNOUNCEMENTS, DEMO_COMPLAINTS } from '@/lib/demoData';
import { formatDateTime } from '@/lib/validation';
import { fetchAnnouncements } from '@/services/announcementService';
import { calculateComplaintStats, fetchMyComplaints } from '@/services/complaintService';
import { Announcement, Complaint } from '@/types';

interface QuickActionItem {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  bg: string;
  onPress: () => void;
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { user, profile, isAdmin, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadDashboard = useCallback(async () => {
    if (isDemoMode) {
      setComplaints(DEMO_COMPLAINTS);
      setAnnouncements(DEMO_ANNOUNCEMENTS);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!user) return;
    try {
      const [myComplaints, latestAnnouncements] = await Promise.all([
        fetchMyComplaints(user.id),
        fetchAnnouncements(),
      ]);
      setComplaints(myComplaints);
      setAnnouncements(latestAnnouncements.slice(0, 3));
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load dashboard.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemoMode, showToast, user]);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const stats = calculateComplaintStats(complaints);
  const todayLabel = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const quickActions: QuickActionItem[] = [
    {
      label: 'Ask AI',
      icon: 'sparkles',
      color: Theme.colors.primary,
      bg: Theme.colors.primarySoft,
      onPress: () => router.push('/(tabs)/assistant'),
    },
    {
      label: 'Submit Complaint',
      icon: 'add-circle',
      color: '#DC2626',
      bg: Theme.colors.errorSoft,
      onPress: () => router.push({ pathname: '/(tabs)/complaints', params: { action: 'new' } }),
    },
    {
      label: 'Track Complaint',
      icon: 'pulse',
      color: '#D97706',
      bg: Theme.colors.warningSoft,
      onPress: () => router.push('/(tabs)/complaints'),
    },
    {
      label: 'Study Notes',
      icon: 'book',
      color: Theme.colors.success,
      bg: Theme.colors.successSoft,
      onPress: () => router.push('/(tabs)/notes'),
    },
    {
      label: 'Announcements',
      icon: 'megaphone',
      color: '#0284C7',
      bg: Theme.colors.infoSoft,
      onPress: () => router.push('/announcements'),
    },
    {
      label: 'My Profile',
      icon: 'person',
      color: '#4F46E5',
      bg: '#EEF2FF',
      onPress: () => router.push('/(tabs)/profile'),
    },
  ];

  const initials = (profile?.full_name || 'Student')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingBottom: 28 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            loadDashboard();
          }}
          tintColor={Theme.colors.primary}
        />
      }>
      {/* Hero Banner */}
      <LinearGradient
        colors={['#1D4ED8', '#2563EB']}
        style={[styles.hero, { paddingTop: Math.max(insets.top + 14, 24) }]}>
        <View style={styles.heroTop}>
          <View style={styles.heroTextWrap}>
            <Text style={styles.dateText}>{todayLabel}</Text>
            <Text style={styles.welcomeText} numberOfLines={1}>
              Hi, {profile?.full_name || 'Student'}
            </Text>
            <Text style={styles.collegeText} numberOfLines={1}>
              {profile?.college_name || 'CampusSaathi Smart Campus'}
              {profile?.department ? ` • ${profile.department}` : ''}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push('/(tabs)/profile')}
            style={styles.avatarWrap}
            accessibilityLabel="Open profile">
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatarImage} />
            ) : (
              <Text style={styles.avatarInitials}>{initials}</Text>
            )}
          </TouchableOpacity>
        </View>

        {isAdmin ? (
          <TouchableOpacity
            style={styles.adminPill}
            onPress={() => router.push('/admin/dashboard')}>
            <Ionicons name="shield-checkmark" size={16} color={Theme.colors.primary} />
            <Text style={styles.adminPillText}>Open Admin Command Center</Text>
            <Ionicons name="chevron-forward" size={16} color={Theme.colors.primary} />
          </TouchableOpacity>
        ) : null}
      </LinearGradient>

      <View style={styles.body}>
        {/* Complaint Statistics */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>My Complaint Summary</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/complaints')}>
            <Text style={styles.linkText}>View All</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.statsRow}>
          <StatCard
            label="Total"
            value={stats.total}
            icon="layers-outline"
            tintColor={Theme.colors.primary}
            tintBg={Theme.colors.primarySoft}
          />
          <StatCard
            label="Pending"
            value={stats.pending}
            icon="time-outline"
            tintColor="#B45309"
            tintBg={Theme.colors.warningSoft}
          />
          <StatCard
            label="Resolved"
            value={stats.resolved}
            icon="checkmark-done-outline"
            tintColor={Theme.colors.success}
            tintBg={Theme.colors.successSoft}
          />
        </View>

        {/* Quick Actions Grid */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsGrid}>
          {quickActions.map((item) => (
            <TouchableOpacity
              key={item.label}
              activeOpacity={0.82}
              onPress={item.onPress}
              style={styles.actionCard}>
              <View style={[styles.actionIcon, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={22} color={item.color} />
              </View>
              <Text style={styles.actionLabel}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* AI & Study Shortcuts */}
        <View style={styles.shortcutRow}>
          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.shortcutCard, { backgroundColor: Theme.colors.primarySoft }]}
            onPress={() => router.push('/(tabs)/assistant')}>
            <Ionicons name="sparkles" size={22} color={Theme.colors.primary} />
            <View style={styles.shortcutBody}>
              <Text style={styles.shortcutTitle}>AI Campus Assistant</Text>
              <Text style={styles.shortcutDesc}>Ask in English or Telugu</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            style={[styles.shortcutCard, { backgroundColor: Theme.colors.successSoft }]}
            onPress={() => router.push('/(tabs)/notes')}>
            <Ionicons name="document-text" size={22} color={Theme.colors.success} />
            <View style={styles.shortcutBody}>
              <Text style={styles.shortcutTitle}>Study Materials</Text>
              <Text style={styles.shortcutDesc}>PDF notes by subject</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Campus Announcements */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Campus Announcements</Text>
          <TouchableOpacity onPress={() => router.push('/announcements')}>
            <Text style={styles.linkText}>See All</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <Loading label="Loading campus updates..." />
        ) : announcements.length === 0 ? (
          <EmptyState
            icon="megaphone-outline"
            title="No Announcements Yet"
            description="Official college notices, exam updates, and hostel alerts will appear here."
          />
        ) : (
          <View style={styles.stackGap}>
            {announcements.map((item) => (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.85}
                onPress={() => router.push('/announcements')}
                style={styles.noticeCard}>
                <View style={styles.noticeTop}>
                  <View style={styles.noticeBadge}>
                    <Text style={styles.noticeBadgeText}>{item.category}</Text>
                  </View>
                  <Text style={styles.noticeDate}>{formatDateTime(item.created_at)}</Text>
                </View>
                <Text style={styles.noticeTitle} numberOfLines={2}>
                  {item.title}
                </Text>
                <Text style={styles.noticeDesc} numberOfLines={2}>
                  {item.description}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Recent Complaints */}
        {complaints.length > 0 ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Complaints</Text>
              <TouchableOpacity onPress={() => router.push('/(tabs)/complaints')}>
                <Text style={styles.linkText}>Track All</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.stackGap}>
              {complaints.slice(0, 2).map((c) => (
                <ComplaintCard
                  key={c.id}
                  complaint={c}
                  onPress={() =>
                    router.push({ pathname: '/complaint-detail', params: { id: c.id } })
                  }
                />
              ))}
            </View>
          </>
        ) : null}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  hero: {
    paddingHorizontal: 18,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    gap: 14,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroTextWrap: {
    flex: 1,
    gap: 3,
  },
  dateText: {
    fontSize: 12,
    color: Theme.colors.primaryLight,
    fontWeight: '600',
  },
  welcomeText: {
    fontSize: 24,
    fontWeight: '800',
    color: Theme.colors.white,
  },
  collegeText: {
    fontSize: 13,
    color: '#E0E7FF',
    fontWeight: '500',
  },
  avatarWrap: {
    width: 52,
    height: 52,
    borderRadius: Theme.radius.full,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarInitials: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.white,
  },
  adminPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Theme.colors.white,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: Theme.radius.md,
  },
  adminPillText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  body: {
    padding: 16,
    gap: 14,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  linkText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  actionCard: {
    width: '31.5%',
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    gap: 8,
    ...Theme.shadow.card,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.secondary,
    textAlign: 'center',
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: 10,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  shortcutBody: {
    flex: 1,
  },
  shortcutTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  shortcutDesc: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    marginTop: 2,
  },
  stackGap: {
    gap: 10,
  },
  noticeCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
    gap: 6,
    ...Theme.shadow.card,
  },
  noticeTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  noticeBadge: {
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  noticeBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  noticeDate: {
    fontSize: 11,
    color: Theme.colors.textMuted,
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
});
