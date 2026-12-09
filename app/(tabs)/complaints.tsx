import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { ComplaintCard } from '@/components/ComplaintCard';
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DEMO_COMPLAINTS } from '@/lib/demoData';
import { classifyComplaintWithAI } from '@/lib/gemini';
import {
  COMPLAINT_CATEGORIES,
  validateComplaintInput,
  validateImageFile,
} from '@/lib/validation';
import {
  createComplaint,
  fetchMyComplaints,
  seedDemoComplaintsForUser,
} from '@/services/complaintService';
import {
  Complaint,
  ComplaintCategory,
  ComplaintPriority,
  ComplaintStatus,
} from '@/types';

const STATUS_FILTERS: Array<{ label: string; value: 'all' | ComplaintStatus }> = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Resolved', value: 'resolved' },
];

const PRIORITIES: ComplaintPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export default function ComplaintsScreen() {
  const { action } = useLocalSearchParams<{ action?: string }>();
  const { user, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);

  // Submit complaint modal state
  const [modalVisible, setModalVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>('Hostel');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<ComplaintPriority>('Medium');
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [duplicateHint, setDuplicateHint] = useState<string | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string | null>(null);
  const [classifying, setClassifying] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (action === 'new') {
      setModalVisible(true);
    }
  }, [action]);

  const loadComplaints = useCallback(async () => {
    if (isDemoMode) {
      setComplaints(DEMO_COMPLAINTS);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    if (!user) return;
    try {
      const list = await fetchMyComplaints(user.id);
      setComplaints(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load complaints.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemoMode, showToast, user]);

  useFocusEffect(
    useCallback(() => {
      loadComplaints();
    }, [loadComplaints])
  );

  const filteredComplaints = useMemo(() => {
    if (statusFilter === 'all') return complaints;
    return complaints.filter((c) => c.status === statusFilter);
  }, [complaints, statusFilter]);

  const recentUpdateCount = useMemo(
    () => complaints.filter((c) => c.status !== 'pending' || Boolean(c.admin_notes)).length,
    [complaints]
  );

  const resetForm = () => {
    setTitle('');
    setCategory('Hostel');
    setLocation('');
    setDescription('');
    setPriority('Medium');
    setAiSummary(null);
    setDuplicateHint(null);
    setImageUri(null);
    setImageMime(null);
  };

  const handlePickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Permission is needed to attach a complaint photo.', 'warning');
      return;
    }

    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.75,
    });
    if (res.canceled || !res.assets?.[0]) return;
    const asset = res.assets[0];
    const err = validateImageFile({ fileSize: asset.fileSize, mimeType: asset.mimeType });
    if (err) {
      showToast(err, 'error');
      return;
    }
    setImageUri(asset.uri);
    setImageMime(asset.mimeType ?? 'image/jpeg');
  };

  const handleAIClassify = async () => {
    if (title.trim().length < 3 || description.trim().length < 10) {
      showToast('Enter a title and description (10+ chars) before running AI assist.', 'warning');
      return;
    }
    try {
      setClassifying(true);
      const result = await classifyComplaintWithAI({
        title,
        description,
        location,
        existingComplaints: complaints,
      });
      setCategory(result.suggestedCategory);
      setPriority(result.priority);
      setAiSummary(result.summary);
      setDuplicateHint(result.possibleDuplicateHint ?? null);
      showToast(
        result.source === 'gemini'
          ? 'Gemini AI categorized and summarized your complaint!'
          : 'Smart classification applied (offline fallback).',
        'success'
      );
    } finally {
      setClassifying(false);
    }
  };

  const handleSubmit = async () => {
    const validationErr = validateComplaintInput({
      title,
      category,
      description,
      location,
    });
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }

    if (isDemoMode || !user) {
      const demoTicket: Complaint = {
        id: `demo-comp-${Date.now()}`,
        complaint_number: `CS-DEMO-${Math.floor(1100 + Math.random() * 8900)}`,
        user_id: 'demo-student',
        title: `[DEMO] ${title.trim()}`,
        category,
        description: description.trim(),
        ai_summary: aiSummary,
        image_url: null,
        location: location.trim(),
        priority,
        status: 'pending',
        admin_notes: null,
        is_demo: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      setComplaints((prev) => [demoTicket, ...prev]);
      setModalVisible(false);
      resetForm();
      showToast(`Demo ticket ${demoTicket.complaint_number} added (sign in to save to DB).`, 'info');
      return;
    }

    try {
      setSubmitting(true);
      const created = await createComplaint({
        userId: user.id,
        title,
        category,
        description,
        location,
        priority,
        aiSummary,
        imageUri,
        imageMimeType: imageMime,
      });
      setComplaints((prev) => [created, ...prev]);
      setModalVisible(false);
      resetForm();
      showToast(`Complaint ${created.complaint_number} submitted!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit complaint.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLoadDemo = async () => {
    if (!user) return;
    try {
      setSeedingDemo(true);
      const created = await seedDemoComplaintsForUser(user.id);
      setComplaints((prev) => [...created, ...prev]);
      showToast('5 sample [DEMO] complaints loaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load demo complaints.', 'error');
    } finally {
      setSeedingDemo(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Smart Complaints"
        subtitle="AI-assisted reporting & real-time tracking"
        rightAction={
          <TouchableOpacity style={styles.newBtn} onPress={() => setModalVisible(true)}>
            <Ionicons name="add" size={20} color={Theme.colors.white} />
            <Text style={styles.newBtnText}>New</Text>
          </TouchableOpacity>
        }
      />

      {recentUpdateCount > 0 ? (
        <View style={styles.updateBanner}>
          <Ionicons name="notifications-outline" size={16} color={Theme.colors.primary} />
          <Text style={styles.updateBannerText}>
            You have {recentUpdateCount} ticket{recentUpdateCount > 1 ? 's' : ''} with status updates
            or admin notes. Tap a card to inspect.
          </Text>
        </View>
      ) : null}

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}>
        {STATUS_FILTERS.map((f) => {
          const active = statusFilter === f.value;
          return (
            <TouchableOpacity
              key={f.value}
              onPress={() => setStatusFilter(f.value)}
              style={[styles.filterChip, active && styles.filterChipActive]}>
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{f.label}</Text>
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
              loadComplaints();
            }}
          />
        }>
        {loading ? (
          <Loading label="Loading your complaints..." />
        ) : filteredComplaints.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="clipboard-outline"
              title="No Complaints Found"
              description="Submit a hostel, Wi-Fi, water, classroom, or campus issue and track it live."
              actionLabel="Submit Complaint"
              onAction={() => setModalVisible(true)}
            />
            {complaints.length === 0 ? (
              <Button
                title={seedingDemo ? 'Loading Demo Data...' : 'Load 5 Sample [DEMO] Complaints'}
                variant="ghost"
                onPress={handleLoadDemo}
                loading={seedingDemo}
              />
            ) : null}
          </View>
        ) : (
          filteredComplaints.map((item) => (
            <ComplaintCard
              key={item.id}
              complaint={item}
              onPress={() =>
                router.push({ pathname: '/complaint-detail', params: { id: item.id } })
              }
            />
          ))
        )}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Submit Campus Complaint</Text>
            <TouchableOpacity
              onPress={() => {
                setModalVisible(false);
                resetForm();
              }}>
              <Ionicons name="close" size={24} color={Theme.colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
              <Text style={styles.label}>Complaint Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Hostel Block B water pipe leaking"
                placeholderTextColor={Theme.colors.textMuted}
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Location / Hostel Block</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Boys Hostel Block B - Room 204"
                placeholderTextColor={Theme.colors.textMuted}
                value={location}
                onChangeText={setLocation}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Detailed Description</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Describe the issue clearly so the campus team can act quickly..."
                placeholderTextColor={Theme.colors.textMuted}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <Button
              title={classifying ? 'Analyzing with Gemini AI...' : 'AI Auto-Classify & Summarize'}
              variant="outline"
              onPress={handleAIClassify}
              loading={classifying}
              icon={<Ionicons name="sparkles" size={16} color={Theme.colors.primary} />}
            />

            {aiSummary ? (
              <View style={styles.aiBox}>
                <Text style={styles.aiLabel}>AI Summary</Text>
                <Text style={styles.aiText}>{aiSummary}</Text>
                {duplicateHint ? (
                  <View style={styles.dupBox}>
                    <Ionicons name="alert-circle" size={15} color="#B45309" />
                    <Text style={styles.dupText}>{duplicateHint}</Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.field}>
              <Text style={styles.label}>Category</Text>
              <View style={styles.chipGrid}>
                {COMPLAINT_CATEGORIES.map((cat) => (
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
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Urgency / Priority</Text>
              <View style={styles.chipGrid}>
                {PRIORITIES.map((p) => (
                  <TouchableOpacity
                    key={p}
                    onPress={() => setPriority(p)}
                    style={[styles.chip, priority === p && styles.chipSelected]}>
                    <Text style={[styles.chipText, priority === p && styles.chipTextSelected]}>
                      {p}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Photo Attachment (Optional, max 5 MB)</Text>
              {imageUri ? (
                <View style={styles.previewWrap}>
                  <Image source={{ uri: imageUri }} style={styles.previewImg} />
                  <TouchableOpacity
                    style={styles.removeImgBtn}
                    onPress={() => {
                      setImageUri(null);
                      setImageMime(null);
                    }}>
                    <Ionicons name="close-circle" size={24} color={Theme.colors.error} />
                  </TouchableOpacity>
                </View>
              ) : (
                <TouchableOpacity style={styles.uploadBox} onPress={handlePickImage}>
                  <Ionicons name="image-outline" size={22} color={Theme.colors.primary} />
                  <Text style={styles.uploadText}>Attach Photo from Gallery</Text>
                </TouchableOpacity>
              )}
            </View>

            <Button title="Submit Complaint" onPress={handleSubmit} loading={submitting} />
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  newBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  newBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.white,
  },
  updateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.primaryLight,
  },
  updateBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Theme.colors.primaryDark,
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
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceMuted,
  },
  filterChipActive: {
    backgroundColor: Theme.colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  filterTextActive: {
    color: Theme.colors.white,
  },
  list: {
    padding: 16,
    gap: 12,
    paddingBottom: 32,
  },
  emptyWrap: {
    gap: 10,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  modalScroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 40,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.secondary,
  },
  input: {
    minHeight: 46,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
  textArea: {
    minHeight: 104,
    paddingTop: 12,
  },
  aiBox: {
    backgroundColor: Theme.colors.primarySoft,
    borderWidth: 1,
    borderColor: Theme.colors.primaryLight,
    borderRadius: Theme.radius.md,
    padding: 12,
    gap: 6,
  },
  aiLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  aiText: {
    fontSize: 13,
    color: Theme.colors.secondary,
    lineHeight: 18,
  },
  dupBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.warningSoft,
    borderRadius: Theme.radius.sm,
    padding: 8,
    marginTop: 4,
  },
  dupText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  chipSelected: {
    backgroundColor: Theme.colors.primarySoft,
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
  uploadBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primarySoft,
  },
  uploadText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  previewWrap: {
    position: 'relative',
    borderRadius: Theme.radius.md,
    overflow: 'hidden',
  },
  previewImg: {
    width: '100%',
    height: 180,
    borderRadius: Theme.radius.md,
  },
  removeImgBtn: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: Theme.colors.white,
    borderRadius: 12,
  },
});
