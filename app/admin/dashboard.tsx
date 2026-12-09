import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { ComplaintCard } from '@/components/ComplaintCard';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { StatCard } from '@/components/StatCard';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { calculateComplaintStats, fetchAllComplaintsAdmin } from '@/services/complaintService';
import { Complaint } from '@/types';

export default function AdminDashboardScreen() {
  const { isAdmin, isLoading } = useAuth();
  const { showToast } = useToast();
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    try {
      const all = await fetchAllComplaintsAdmin();
      setComplaints(all);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load admin dashboard.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  if (isLoading) {
    return <Loading fullScreen label="Verifying admin access..." />;
  }

  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <Header title="Admin Dashboard" showBack />
        <View style={styles.pad}>
          <EmptyState
            icon="lock-closed-outline"
            title="Administrator Access Required"
            description="Only authorized college administrators can access this portal."
            actionLabel="Return to Home"
            onAction={() => router.replace('/(tabs)/home')}
          />
        </View>
      </View>
    );
  }

  const stats = calculateComplaintStats(complaints);

  return (
    <View style={styles.container}>
      <Header
        title="Admin Command Center"
        subtitle="Campus complaint & announcement management"
        showBack
      />
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
          />
        }>
        <Text style={styles.sectionTitle}>Campus Complaint Statistics</Text>
        <View style={styles.statsGrid}>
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
          </View>
          <View style={styles.statsRow}>
            <StatCard
              label="In Progress"
              value={stats.inProgress}
              icon="construct-outline"
              tintColor={Theme.colors.info}
              tintBg={Theme.colors.infoSoft}
            />
            <StatCard
              label="Resolved"
              value={stats.resolved}
              icon="checkmark-done-outline"
              tintColor={Theme.colors.success}
              tintBg={Theme.colors.successSoft}
            />
          </View>
        </View>

        <Text style={styles.sectionTitle}>Admin Modules</Text>
        <View style={styles.actionStack}>
          <TouchableOpacity
            style={styles.moduleCard}
            onPress={() => router.push('/admin/complaints')}>
            <View style={[styles.moduleIcon, { backgroundColor: Theme.colors.primarySoft }]}>
              <Ionicons name="clipboard" size={22} color={Theme.colors.primary} />
            </View>
            <View style={styles.moduleText}>
              <Text style={styles.moduleTitle}>Manage All Complaints</Text>
              <Text style={styles.moduleSub}>
                Filter by status/category, search, and add resolution notes
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.moduleCard}
            onPress={() => router.push('/admin/announcements')}>
            <View style={[styles.moduleIcon, { backgroundColor: Theme.colors.infoSoft }]}>
              <Ionicons name="megaphone" size={22} color={Theme.colors.info} />
            </View>
            <View style={styles.moduleText}>
              <Text style={styles.moduleTitle}>Publish Announcements</Text>
              <Text style={styles.moduleSub}>
                Post exam, hostel, event, and urgent campus notices
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Theme.colors.textMuted} />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Latest Student Tickets</Text>
          <TouchableOpacity onPress={() => router.push('/admin/complaints')}>
            <Text style={styles.link}>Manage All</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <Loading label="Loading tickets..." />
        ) : complaints.length === 0 ? (
          <EmptyState
            icon="checkmark-circle-outline"
            title="No Complaints Submitted Yet"
            description="Student complaints will appear here in real time once submitted."
          />
        ) : (
          complaints.slice(0, 4).map((c) => (
            <ComplaintCard
              key={c.id}
              complaint={c}
              showStudentInfo
              onPress={() => router.push('/admin/complaints')}
            />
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
    paddingBottom: 32,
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
  link: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  statsGrid: {
    gap: 10,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionStack: {
    gap: 10,
  },
  moduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 14,
    ...Theme.shadow.card,
  },
  moduleIcon: {
    width: 44,
    height: 44,
    borderRadius: Theme.radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleText: {
    flex: 1,
    gap: 2,
  },
  moduleTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  moduleSub: {
    fontSize: 12,
    color: Theme.colors.textMuted,
  },
});
