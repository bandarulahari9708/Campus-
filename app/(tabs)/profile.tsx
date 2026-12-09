import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { STUDY_YEARS, validateImageFile } from '@/lib/validation';
import { updateStudentProfile, uploadProfileAvatar } from '@/services/authService';

export default function ProfileScreen() {
  const { user, profile, isAdmin, isDemoMode, refreshProfile, signOut } = useAuth();
  const { showToast } = useToast();

  const [editVisible, setEditVisible] = useState(false);
  const [fullName, setFullName] = useState(profile?.full_name ?? '');
  const [collegeName, setCollegeName] = useState(profile?.college_name ?? '');
  const [department, setDepartment] = useState(profile?.department ?? '');
  const [studyYear, setStudyYear] = useState(profile?.study_year ?? STUDY_YEARS[0]);
  const [studentId, setStudentId] = useState(profile?.student_id ?? '');
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const openEditModal = () => {
    setFullName(profile?.full_name ?? '');
    setCollegeName(profile?.college_name ?? '');
    setDepartment(profile?.department ?? '');
    setStudyYear(profile?.study_year || STUDY_YEARS[0]);
    setStudentId(profile?.student_id ?? '');
    setEditVisible(true);
  };

  const handleSaveProfile = async () => {
    if (isDemoMode || !user) {
      showToast('Sign in with a student account to save profile changes.', 'warning');
      return;
    }
    if (fullName.trim().length < 2) {
      showToast('Full name must be at least 2 characters.', 'error');
      return;
    }

    try {
      setSaving(true);
      await updateStudentProfile(user.id, {
        full_name: fullName,
        college_name: collegeName,
        department,
        study_year: studyYear,
        student_id: studentId,
      });
      await refreshProfile();
      setEditVisible(false);
      showToast('Profile updated successfully.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePhoto = async () => {
    if (isDemoMode || !user) {
      showToast('Sign in with a student account to upload a profile picture.', 'warning');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showToast('Gallery permission is required to upload a profile picture.', 'warning');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (result.canceled || !result.assets?.[0]) return;
    const asset = result.assets[0];
    const validationErr = validateImageFile({
      fileSize: asset.fileSize,
      mimeType: asset.mimeType,
    });
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }

    try {
      setUploadingAvatar(true);
      await uploadProfileAvatar(user.id, asset.uri, asset.mimeType ?? 'image/jpeg');
      await refreshProfile();
      showToast('Profile picture updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to upload photo.', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out of CampusSaathi?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          try {
            await signOut();
            router.replace('/login');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Logout failed.', 'error');
          }
        },
      },
    ]);
  };

  const initials = (profile?.full_name || 'CS')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.container}>
      <Header
        title="My Profile"
        subtitle={isAdmin ? 'Administrator Account' : 'Student Account'}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.profileCard}>
          <TouchableOpacity
            onPress={handleChangePhoto}
            disabled={uploadingAvatar}
            style={styles.avatarContainer}>
            {profile?.avatar_url ? (
              <Image source={{ uri: profile.avatar_url }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
            )}
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color={Theme.colors.white} />
            </View>
          </TouchableOpacity>

          <Text style={styles.name}>{profile?.full_name || 'CampusSaathi Student'}</Text>
          <Text style={styles.email}>{profile?.email || user?.email}</Text>

          <View style={styles.roleBadge}>
            <Ionicons
              name={isAdmin ? 'shield-checkmark' : 'school'}
              size={14}
              color={Theme.colors.primary}
            />
            <Text style={styles.roleText}>{isAdmin ? 'Admin' : 'Student'}</Text>
          </View>

          <Button
            title={uploadingAvatar ? 'Uploading Photo...' : 'Change Photo'}
            variant="outline"
            onPress={handleChangePhoto}
            loading={uploadingAvatar}
            style={styles.photoBtn}
          />
        </View>

        <View style={styles.infoCard}>
          <View style={styles.infoHeader}>
            <Text style={styles.sectionTitle}>Academic Details</Text>
            <TouchableOpacity onPress={openEditModal} style={styles.editLink}>
              <Ionicons name="create-outline" size={16} color={Theme.colors.primary} />
              <Text style={styles.editText}>Edit</Text>
            </TouchableOpacity>
          </View>

          <DetailRow label="College" value={profile?.college_name || 'Not set'} />
          <DetailRow label="Department" value={profile?.department || 'Not set'} />
          <DetailRow label="Year of Study" value={profile?.study_year || 'Not set'} />
          <DetailRow label="Student ID" value={profile?.student_id || 'Not set'} />
        </View>

        <View style={styles.menuCard}>
          <MenuItem
            icon="clipboard-outline"
            title="View My Complaints"
            subtitle="Track ticket status and admin replies"
            onPress={() => router.push('/(tabs)/complaints')}
          />
          <MenuItem
            icon="book-outline"
            title="View Study Materials"
            subtitle="Access subject PDFs and shared notes"
            onPress={() => router.push('/(tabs)/notes')}
          />
          <MenuItem
            icon="megaphone-outline"
            title="Campus Announcements"
            subtitle="Read latest exam, hostel, and campus notices"
            onPress={() => router.push('/announcements')}
          />
          {isAdmin ? (
            <MenuItem
              icon="shield-checkmark-outline"
              title="Admin Dashboard"
              subtitle="Manage student complaints and announcements"
              onPress={() => router.push('/admin/dashboard')}
            />
          ) : null}
        </View>

        <Button
          title={isDemoMode ? 'Sign In / Exit Demo Mode' : 'Logout'}
          variant={isDemoMode ? 'primary' : 'danger'}
          onPress={
            isDemoMode
              ? async () => {
                  await signOut();
                  router.replace('/login');
                }
              : handleLogout
          }
          icon={
            <Ionicons
              name={isDemoMode ? 'log-in-outline' : 'log-out-outline'}
              size={18}
              color={Theme.colors.white}
            />
          }
        />
      </ScrollView>

      <Modal visible={editVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TextInput
              style={styles.input}
              placeholder="Full Name"
              value={fullName}
              onChangeText={setFullName}
            />
            <TextInput
              style={styles.input}
              placeholder="College Name"
              value={collegeName}
              onChangeText={setCollegeName}
            />
            <TextInput
              style={styles.input}
              placeholder="Department (e.g. CSE)"
              value={department}
              onChangeText={setDepartment}
            />
            <TextInput
              style={styles.input}
              placeholder="Student ID"
              value={studentId}
              onChangeText={setStudentId}
            />

            <View style={styles.chipWrap}>
              {STUDY_YEARS.map((yr) => (
                <TouchableOpacity
                  key={yr}
                  onPress={() => setStudyYear(yr)}
                  style={[styles.chip, studyYear === yr && styles.chipSelected]}>
                  <Text style={[styles.chipText, studyYear === yr && styles.chipTextSelected]}>
                    {yr}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setEditVisible(false)}
                style={styles.modalBtn}
              />
              <Button title="Save" onPress={handleSaveProfile} loading={saving} style={styles.modalBtn} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

function MenuItem({
  icon,
  title,
  subtitle,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity style={styles.menuItem} onPress={onPress}>
      <View style={styles.menuIcon}>
        <Ionicons name={icon} size={20} color={Theme.colors.primary} />
      </View>
      <View style={styles.menuTextWrap}>
        <Text style={styles.menuTitle}>{title}</Text>
        <Text style={styles.menuSubtitle}>{subtitle}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={Theme.colors.textMuted} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  scroll: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  profileCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    ...Theme.shadow.card,
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 4,
  },
  avatar: {
    width: 92,
    height: 92,
    borderRadius: 46,
  },
  avatarFallback: {
    width: 92,
    height: 92,
    borderRadius: 46,
    backgroundColor: Theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '800',
    color: Theme.colors.primary,
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: Theme.colors.primary,
    borderWidth: 2,
    borderColor: Theme.colors.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    color: Theme.colors.secondary,
  },
  email: {
    fontSize: 13,
    color: Theme.colors.textMuted,
  },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Theme.radius.full,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  photoBtn: {
    marginTop: 6,
    minHeight: 40,
  },
  infoCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 16,
    gap: 10,
    ...Theme.shadow.card,
  },
  infoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  editText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceMuted,
  },
  detailLabel: {
    fontSize: 13,
    color: Theme.colors.textMuted,
    fontWeight: '500',
  },
  detailValue: {
    fontSize: 14,
    color: Theme.colors.secondary,
    fontWeight: '600',
    maxWidth: '62%',
    textAlign: 'right',
  },
  menuCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    overflow: 'hidden',
    ...Theme.shadow.card,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.surfaceMuted,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: Theme.radius.md,
    backgroundColor: Theme.colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  menuSubtitle: {
    fontSize: 12,
    color: Theme.colors.textMuted,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 18,
  },
  modalCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  input: {
    minHeight: 44,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    fontSize: 14,
    color: Theme.colors.secondary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.full,
    backgroundColor: Theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Theme.colors.border,
  },
  chipSelected: {
    backgroundColor: Theme.colors.primarySoft,
    borderColor: Theme.colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: Theme.colors.textSecondary,
    fontWeight: '600',
  },
  chipTextSelected: {
    color: Theme.colors.primary,
    fontWeight: '700',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalBtn: {
    flex: 1,
  },
});
