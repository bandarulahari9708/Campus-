import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useToast } from '@/context/ToastContext';
import { DEMO_COMPLAINTS } from '@/lib/demoData';
import { supabase } from '@/lib/supabase';
import { formatDateTime } from '@/lib/validation';
import { getComplaintImageSignedUrl } from '@/services/complaintService';
import { Complaint } from '@/types';

export default function ComplaintDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { showToast } = useToast();
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [signedImageUrl, setSignedImageUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!id) {
        setLoading(false);
        return;
      }
      if (id.startsWith('demo-comp-')) {
        const demoItem = DEMO_COMPLAINTS.find((c) => c.id === id) ?? null;
        if (active) {
          setComplaint(demoItem);
          setLoading(false);
        }
        return;
      }
      try {
        const { data, error } = await supabase
          .from('complaints')
          .select('*')
          .eq('id', id)
          .maybeSingle();

        if (error) throw new Error(error.message);
        if (active && data) {
          setComplaint(data as Complaint);
          if (data.image_url) {
            const url = await getComplaintImageSignedUrl(data.image_url);
            if (active) setSignedImageUrl(url);
          }
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Failed to load complaint details.', 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id, showToast]);

  const statusSteps = [
    { key: 'pending', label: 'Submitted & Pending' },
    { key: 'in_progress', label: 'In Progress' },
    { key: 'resolved', label: 'Resolved' },
  ];

  const activeIndex = complaint
    ? statusSteps.findIndex((s) => s.key === complaint.status)
    : 0;

  return (
    <View style={styles.container}>
      <Header
        title={complaint?.complaint_number || 'Complaint Details'}
        subtitle={complaint ? `${complaint.category} • ${complaint.priority} Priority` : undefined}
        showBack
      />
      {loading ? (
        <Loading fullScreen label="Loading ticket..." />
      ) : !complaint ? (
        <View style={styles.centerPad}>
          <EmptyState
            icon="alert-circle-outline"
            title="Complaint Not Found"
            description="This complaint could not be loaded or you do not have access to it."
          />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.card}>
            <Text style={styles.title}>{complaint.title}</Text>
            <Text style={styles.date}>
              Submitted on {formatDateTime(complaint.created_at)} • {complaint.location}
            </Text>

            {complaint.ai_summary ? (
              <View style={styles.aiBox}>
                <Text style={styles.aiLabel}>AI Summary</Text>
                <Text style={styles.aiText}>{complaint.ai_summary}</Text>
              </View>
            ) : null}

            <Text style={styles.sectionHeading}>Description</Text>
            <Text style={styles.bodyText}>{complaint.description}</Text>

            {signedImageUrl ? (
              <View style={styles.imgWrap}>
                <Text style={styles.sectionHeading}>Attachment</Text>
                <Image source={{ uri: signedImageUrl }} style={styles.image} resizeMode="cover" />
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionHeading}>Status Tracker</Text>
            <View style={styles.timeline}>
              {statusSteps.map((step, index) => {
                const completed = index <= activeIndex;
                return (
                  <View key={step.key} style={styles.timelineRow}>
                    <View
                      style={[
                        styles.dot,
                        completed ? styles.dotCompleted : styles.dotPending,
                      ]}>
                      {completed ? (
                        <Ionicons name="checkmark" size={12} color={Theme.colors.white} />
                      ) : null}
                    </View>
                    <Text
                      style={[
                        styles.stepLabel,
                        completed && styles.stepLabelActive,
                      ]}>
                      {step.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <View style={styles.card}>
            <Text style={styles.sectionHeading}>Administration Notes</Text>
            <Text style={styles.bodyText}>
              {complaint.admin_notes || 'No resolution notes added yet. Updates from campus administration will appear here.'}
            </Text>
          </View>
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  centerPad: {
    padding: 16,
  },
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    gap: 10,
    ...Theme.shadow.card,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: Theme.colors.secondary,
  },
  date: {
    fontSize: 12,
    color: Theme.colors.textMuted,
    fontWeight: '600',
  },
  aiBox: {
    backgroundColor: Theme.colors.primarySoft,
    borderRadius: Theme.radius.md,
    padding: 12,
    gap: 4,
  },
  aiLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  aiText: {
    fontSize: 13,
    color: Theme.colors.secondary,
    lineHeight: 18,
  },
  sectionHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.secondary,
    marginTop: 4,
  },
  bodyText: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 20,
  },
  imgWrap: {
    gap: 8,
    marginTop: 4,
  },
  image: {
    width: '100%',
    height: 210,
    borderRadius: Theme.radius.md,
  },
  timeline: {
    gap: 12,
    marginTop: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  dot: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotCompleted: {
    backgroundColor: Theme.colors.success,
  },
  dotPending: {
    backgroundColor: Theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Theme.colors.borderStrong,
  },
  stepLabel: {
    fontSize: 14,
    color: Theme.colors.textMuted,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: Theme.colors.secondary,
    fontWeight: '700',
  },
});
