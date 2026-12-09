import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { formatDateTime } from '@/lib/validation';
import { Complaint, ComplaintPriority, ComplaintStatus } from '@/types';

interface ComplaintCardProps {
  complaint: Complaint;
  onPress?: () => void;
  showStudentInfo?: boolean;
}

const STATUS_CONFIG: Record<ComplaintStatus, { label: string; bg: string; text: string }> = {
  pending: { label: 'Pending', bg: Theme.colors.warningSoft, text: '#B45309' },
  in_progress: { label: 'In Progress', bg: Theme.colors.infoSoft, text: Theme.colors.info },
  resolved: { label: 'Resolved', bg: Theme.colors.successSoft, text: Theme.colors.success },
};

const PRIORITY_COLOR: Record<ComplaintPriority, string> = {
  Low: Theme.colors.textMuted,
  Medium: Theme.colors.primary,
  High: Theme.colors.warning,
  Urgent: Theme.colors.error,
};

export function ComplaintCard({
  complaint,
  onPress,
  showStudentInfo = false,
}: ComplaintCardProps) {
  const statusCfg = STATUS_CONFIG[complaint.status] ?? STATUS_CONFIG.pending;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      disabled={!onPress}
      style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.idRow}>
          <Text style={styles.number}>{complaint.complaint_number || 'PENDING-ID'}</Text>
          {complaint.is_demo ? (
            <View style={styles.demoTag}>
              <Text style={styles.demoTagText}>DEMO</Text>
            </View>
          ) : null}
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusCfg.bg }]}>
          <Text style={[styles.statusText, { color: statusCfg.text }]}>{statusCfg.label}</Text>
        </View>
      </View>

      <Text style={styles.title} numberOfLines={2}>
        {complaint.title}
      </Text>

      <Text style={styles.description} numberOfLines={2}>
        {complaint.ai_summary || complaint.description}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.metaChip}>
          <Ionicons name="pricetag-outline" size={13} color={Theme.colors.primary} />
          <Text style={styles.metaText}>{complaint.category}</Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="location-outline" size={13} color={Theme.colors.textMuted} />
          <Text style={styles.metaText} numberOfLines={1}>
            {complaint.location}
          </Text>
        </View>
        <View style={styles.metaChip}>
          <Ionicons name="flag-outline" size={13} color={PRIORITY_COLOR[complaint.priority]} />
          <Text style={[styles.metaText, { color: PRIORITY_COLOR[complaint.priority], fontWeight: '700' }]}>
            {complaint.priority}
          </Text>
        </View>
      </View>

      {showStudentInfo && complaint.profiles ? (
        <View style={styles.studentRow}>
          <Ionicons name="person-outline" size={13} color={Theme.colors.textSecondary} />
          <Text style={styles.studentText} numberOfLines={1}>
            {complaint.profiles.full_name} ({complaint.profiles.student_id || 'Student'})
          </Text>
        </View>
      ) : null}

      <View style={styles.footer}>
        <Text style={styles.date}>Submitted {formatDateTime(complaint.created_at)}</Text>
        {complaint.admin_notes ? (
          <View style={styles.notePill}>
            <Ionicons name="chatbox-ellipses-outline" size={12} color={Theme.colors.primary} />
            <Text style={styles.notePillText}>Admin Note</Text>
          </View>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 15,
    gap: 8,
    ...Theme.shadow.card,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  number: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primary,
    letterSpacing: 0.4,
  },
  demoTag: {
    backgroundColor: Theme.colors.surfaceMuted,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  demoTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Theme.colors.textMuted,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  description: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 19,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 2,
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Theme.radius.sm,
    maxWidth: '55%',
  },
  metaText: {
    fontSize: 11,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
  },
  studentText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 8,
    marginTop: 2,
  },
  date: {
    fontSize: 11,
    color: Theme.colors.textMuted,
  },
  notePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Theme.radius.full,
  },
  notePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
});
