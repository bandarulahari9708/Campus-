import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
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
import { COMPLAINT_CATEGORIES } from '@/lib/validation';
import {
  fetchAllComplaintsAdmin,
  getComplaintImageSignedUrl,
  updateComplaintAdmin,
} from '@/services/complaintService';
import { Complaint, ComplaintCategory, ComplaintStatus } from '@/types';

const STATUS_OPTIONS: Array<{ label: string; value: 'all' | ComplaintStatus }> = [
  { label: 'All Status', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Resolved', value: 'resolved' },
];

const UPDATE_STATUSES: Array<{ label: string; value: ComplaintStatus }> = [
  { label: 'Pending', value: 'pending' },
  { label: 'In Progress', value: 'in_progress' },
  { label: 'Resolved', value: 'resolved' },
];

export default function AdminComplaintsScreen() {
  const { isAdmin, isLoading } = useAuth();
  const { showToast } = useToast();

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ComplaintStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ComplaintCategory>('All');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Edit modal
  const [selected, setSelected] = useState<Complaint | null>(null);
  const [signedImg, setSignedImg] = useState<string | null>(null);
  const [nextStatus, setNextStatus] = useState<ComplaintStatus>('pending');
  const [adminNotes, setAdminNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const loadComplaints = useCallback(async () => {
    if (!isAdmin) {
      setLoading(false);
      return;
    }
    try {
      const list = await fetchAllComplaintsAdmin();
      setComplaints(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load complaints.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAdmin, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadComplaints();
    }, [loadComplaints])
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      const matchesCat = categoryFilter === 'All' || c.category === categoryFilter;
      const matchesSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.complaint_number.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        (c.profiles?.full_name ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesCat && matchesSearch;
    });
  }, [categoryFilter, complaints, search, statusFilter]);

  const openComplaintModal = async (item: Complaint) => {
    setSelected(item);
    setNextStatus(item.status);
    setAdminNotes(item.admin_notes ?? '');
    setSignedImg(null);
    if (item.image_url) {
      const url = await getComplaintImageSignedUrl(item.image_url);
      setSignedImg(url);
    }
  };

  const handleSaveUpdate = async () => {
    if (!selected) return;
    try {
      setSaving(true);
      const updated = await updateComplaintAdmin({
        complaintId: selected.id,
        status: nextStatus,
        adminNotes,
      });
      setComplaints((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      setSelected(null);
      showToast(`Ticket ${updated.complaint_number} updated to ${nextStatus}.`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (isLoading) return <Loading fullScreen />;
  if (!isAdmin) {
    return (
      <View style={styles.container}>
        <Header title="Admin Complaints" showBack />
        <View style={styles.pad}>
          <EmptyState
            icon="lock-closed-outline"
            title="Access Denied"
            description="Only administrators can manage campus complaints."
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
        title="Manage Complaints"
        subtitle={`${filtered.length} matching ticket${filtered.length === 1 ? '' : 's'}`}
        showBack
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Theme.colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search ID, title, block, or student name..."
            placeholderTextColor={Theme.colors.textMuted}
            value={search}
            onChangeText={setSearch}
          />
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}>
        {STATUS_OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.value}
            onPress={() => setStatusFilter(opt.value)}
            style={[styles.chip, statusFilter === opt.value && styles.chipActive]}>
            <Text style={[styles.chipText, statusFilter === opt.value && styles.chipTextActive]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}>
        {(['All', ...COMPLAINT_CATEGORIES] as Array<'All' | ComplaintCategory>).map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setCategoryFilter(cat)}
            style={[styles.chip, categoryFilter === cat && styles.chipActive]}>
            <Text style={[styles.chipText, categoryFilter === cat && styles.chipTextActive]}>
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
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
          <Loading label="Loading campus complaints..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="filter-outline"
            title="No Matching Complaints"
            description="Try clearing your search or status/category filters."
          />
        ) : (
          filtered.map((item) => (
            <ComplaintCard
              key={item.id}
              complaint={item}
              showStudentInfo
              onPress={() => openComplaintModal(item)}
            />
          ))
        )}
      </ScrollView>

      <Modal visible={Boolean(selected)} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              {selected?.complaint_number || 'Update Complaint'}
            </Text>
            <TouchableOpacity onPress={() => setSelected(null)}>
              <Ionicons name="close" size={24} color={Theme.colors.secondary} />
            </TouchableOpacity>
          </View>

          {selected ? (
            <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
              <Text style={styles.detailTitle}>{selected.title}</Text>
              <Text style={styles.detailMeta}>
                {selected.category} • {selected.priority} • {selected.location}
              </Text>
              {selected.profiles ? (
                <Text style={styles.detailStudent}>
                  Student: {selected.profiles.full_name} ({selected.profiles.student_id}) •{' '}
                  {selected.profiles.email}
                </Text>
              ) : null}

              <Text style={styles.label}>Description</Text>
              <Text style={styles.descBox}>{selected.description}</Text>

              {signedImg ? (
                <Image source={{ uri: signedImg }} style={styles.imgPreview} resizeMode="cover" />
              ) : null}

              <Text style={styles.label}>Update Status</Text>
              <View style={styles.statusRow}>
                {UPDATE_STATUSES.map((st) => (
                  <TouchableOpacity
                    key={st.value}
                    onPress={() => setNextStatus(st.value)}
                    style={[
                      styles.statusBtn,
                      nextStatus === st.value && styles.statusBtnActive,
                    ]}>
                    <Text
                      style={[
                        styles.statusBtnText,
                        nextStatus === st.value && styles.statusBtnTextActive,
                      ]}>
                      {st.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Admin Resolution Notes</Text>
              <TextInput
                style={styles.notesInput}
                placeholder="Add action taken, technician assigned, or resolution summary..."
                multiline
                textAlignVertical="top"
                value={adminNotes}
                onChangeText={setAdminNotes}
              />

              <Button title="Save Complaint Update" onPress={handleSaveUpdate} loading={saving} />
            </ScrollView>
          ) : null}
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
  pad: {
    padding: 16,
  },
  searchWrap: {
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 6,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
  filterBar: {
    maxHeight: 46,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  filterContent: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 8,
    alignItems: 'center',
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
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
    color: Theme.colors.primary,
  },
  modalScroll: {
    padding: 16,
    gap: 12,
    paddingBottom: 40,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Theme.colors.secondary,
  },
  detailMeta: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textMuted,
  },
  detailStudent: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.secondary,
    marginTop: 4,
  },
  descBox: {
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    padding: 12,
    fontSize: 14,
    color: Theme.colors.textSecondary,
    lineHeight: 20,
  },
  imgPreview: {
    width: '100%',
    height: 190,
    borderRadius: Theme.radius.md,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    alignItems: 'center',
  },
  statusBtnActive: {
    backgroundColor: Theme.colors.primarySoft,
    borderColor: Theme.colors.primary,
  },
  statusBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.textSecondary,
  },
  statusBtnTextActive: {
    color: Theme.colors.primary,
  },
  notesInput: {
    minHeight: 100,
    backgroundColor: Theme.colors.surface,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    padding: 12,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
});
