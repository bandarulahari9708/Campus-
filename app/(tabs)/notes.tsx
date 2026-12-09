import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { useFocusEffect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import React, { useCallback, useMemo, useState } from 'react';
import {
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
import { EmptyState } from '@/components/EmptyState';
import { Header } from '@/components/Header';
import { Loading } from '@/components/Loading';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { DEMO_NOTES } from '@/lib/demoData';
import {
  STUDY_SUBJECTS,
  formatBytes,
  formatDateTime,
  validatePdfFile,
} from '@/lib/validation';
import { fetchStudyNotes, uploadStudyNote } from '@/services/notesService';
import { StudyNote, StudySubject } from '@/types';

const SUBJECT_FILTERS: Array<'All' | StudySubject> = ['All', ...STUDY_SUBJECTS];

export default function NotesScreen() {
  const { user, isDemoMode } = useAuth();
  const { showToast } = useToast();

  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<'All' | StudySubject>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Upload PDF modal
  const [uploadVisible, setUploadVisible] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState<StudySubject>('Data Structures');
  const [description, setDescription] = useState('');
  const [pickedFile, setPickedFile] = useState<{
    uri: string;
    name: string;
    size?: number | null;
  } | null>(null);
  const [uploading, setUploading] = useState(false);

  const loadNotes = useCallback(async () => {
    if (isDemoMode) {
      setNotes(DEMO_NOTES);
      setLoading(false);
      setRefreshing(false);
      return;
    }
    try {
      const list = await fetchStudyNotes();
      setNotes(list);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load study notes.', 'error');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isDemoMode, showToast]);

  useFocusEffect(
    useCallback(() => {
      loadNotes();
    }, [loadNotes])
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      const matchesSubject = selectedSubject === 'All' || n.subject === selectedSubject;
      const matchesQuery =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.subject.toLowerCase().includes(q);
      return matchesSubject && matchesQuery;
    });
  }, [notes, searchQuery, selectedSubject]);

  const handleOpenNote = async (note: StudyNote) => {
    try {
      await WebBrowser.openBrowserAsync(note.file_url);
    } catch {
      showToast('Unable to open this PDF right now.', 'error');
    }
  };

  const handlePickPdf = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: 'application/pdf',
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;

    const asset = res.assets[0];
    const validationErr = validatePdfFile({
      name: asset.name,
      mimeType: asset.mimeType,
      size: asset.size,
    });
    if (validationErr) {
      showToast(validationErr, 'error');
      return;
    }

    setPickedFile({
      uri: asset.uri,
      name: asset.name,
      size: asset.size,
    });
  };

  const handleUpload = async () => {
    if (isDemoMode || !user) {
      showToast('Sign in with a student account to upload PDF notes.', 'warning');
      return;
    }
    if (title.trim().length < 2) {
      showToast('Please enter a note title.', 'error');
      return;
    }
    if (!pickedFile) {
      showToast('Please choose a PDF file to upload.', 'error');
      return;
    }

    try {
      setUploading(true);
      const created = await uploadStudyNote({
        userId: user.id,
        title,
        subject,
        description,
        fileUri: pickedFile.uri,
        fileName: pickedFile.name,
        fileSizeBytes: pickedFile.size,
      });
      setNotes((prev) => [created, ...prev]);
      setUploadVisible(false);
      setTitle('');
      setDescription('');
      setPickedFile(null);
      showToast('Study notes uploaded successfully!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Study Notes"
        subtitle="Share & download subject PDFs"
        rightAction={
          <TouchableOpacity style={styles.uploadBtn} onPress={() => setUploadVisible(true)}>
            <Ionicons name="cloud-upload-outline" size={18} color={Theme.colors.white} />
            <Text style={styles.uploadBtnText}>Upload</Text>
          </TouchableOpacity>
        }
      />

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search" size={18} color={Theme.colors.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search notes by title or subject..."
            placeholderTextColor={Theme.colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={Theme.colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.filterBar}
        contentContainerStyle={styles.filterContent}>
        {SUBJECT_FILTERS.map((subj) => {
          const active = selectedSubject === subj;
          return (
            <TouchableOpacity
              key={subj}
              onPress={() => setSelectedSubject(subj)}
              style={[styles.filterChip, active && styles.filterChipActive]}>
              <Text style={[styles.filterText, active && styles.filterTextActive]}>{subj}</Text>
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
              loadNotes();
            }}
          />
        }>
        {loading ? (
          <Loading label="Loading study materials..." />
        ) : filteredNotes.length === 0 ? (
          <EmptyState
            icon="book-outline"
            title="No Study Notes Match"
            description="Try a different subject filter or upload your own PDF notes for classmates."
            actionLabel="Upload PDF Notes"
            onAction={() => setUploadVisible(true)}
          />
        ) : (
          filteredNotes.map((note) => (
            <View key={note.id} style={styles.noteCard}>
              <View style={styles.noteHeader}>
                <View style={styles.subjectPill}>
                  <Text style={styles.subjectText}>{note.subject}</Text>
                </View>
                <Text style={styles.sizeText}>{formatBytes(note.file_size_bytes)}</Text>
              </View>
              <Text style={styles.noteTitle}>{note.title}</Text>
              {note.description ? (
                <Text style={styles.noteDesc} numberOfLines={2}>
                  {note.description}
                </Text>
              ) : null}
              <View style={styles.noteFooter}>
                <Text style={styles.noteDate}>Added {formatDateTime(note.created_at)}</Text>
                <TouchableOpacity
                  style={styles.downloadBtn}
                  onPress={() => handleOpenNote(note)}>
                  <Ionicons name="download-outline" size={16} color={Theme.colors.primary} />
                  <Text style={styles.downloadText}>View / Download PDF</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={uploadVisible} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Upload PDF Study Notes</Text>
            <TouchableOpacity onPress={() => setUploadVisible(false)}>
              <Ionicons name="close" size={24} color={Theme.colors.secondary} />
            </TouchableOpacity>
          </View>

          <ScrollView contentContainerStyle={styles.modalScroll} keyboardShouldPersistTaps="handled">
            <View style={styles.field}>
              <Text style={styles.label}>Title</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Unit 2 Trees & Graphs Notes"
                value={title}
                onChangeText={setTitle}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Subject</Text>
              <View style={styles.chipGrid}>
                {STUDY_SUBJECTS.map((subj) => (
                  <TouchableOpacity
                    key={subj}
                    onPress={() => setSubject(subj)}
                    style={[styles.chip, subject === subj && styles.chipSelected]}>
                    <Text style={[styles.chipText, subject === subj && styles.chipTextSelected]}>
                      {subj}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Topics covered, unit number, or exam relevance..."
                multiline
                textAlignVertical="top"
                value={description}
                onChangeText={setDescription}
              />
            </View>

            <TouchableOpacity style={styles.pickPdfBtn} onPress={handlePickPdf}>
              <Ionicons name="document-attach-outline" size={22} color={Theme.colors.primary} />
              <Text style={styles.pickPdfText}>
                {pickedFile
                  ? `${pickedFile.name} (${formatBytes(pickedFile.size)})`
                  : 'Select PDF File (max 10 MB)'}
              </Text>
            </TouchableOpacity>

            <Button title="Upload Notes" onPress={handleUpload} loading={uploading} />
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
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Theme.colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Theme.radius.full,
  },
  uploadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.white,
  },
  searchWrap: {
    backgroundColor: Theme.colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 10,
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
    maxHeight: 52,
    backgroundColor: Theme.colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Theme.colors.border,
  },
  filterContent: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    paddingHorizontal: 13,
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
  noteCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 15,
    gap: 8,
    ...Theme.shadow.card,
  },
  noteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  subjectPill: {
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Theme.radius.full,
  },
  subjectText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  sizeText: {
    fontSize: 11,
    fontWeight: '700',
    color: Theme.colors.textMuted,
  },
  noteTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  noteDesc: {
    fontSize: 13,
    color: Theme.colors.textSecondary,
    lineHeight: 18,
  },
  noteFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: Theme.colors.border,
    paddingTop: 8,
    marginTop: 2,
  },
  noteDate: {
    fontSize: 11,
    color: Theme.colors.textMuted,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Theme.colors.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Theme.radius.sm,
  },
  downloadText: {
    fontSize: 12,
    fontWeight: '700',
    color: Theme.colors.primary,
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
    paddingBottom: 36,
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
    minHeight: 88,
    paddingTop: 12,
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
  pickPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: Theme.radius.md,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: Theme.colors.primary,
    backgroundColor: Theme.colors.primarySoft,
  },
  pickPdfText: {
    fontSize: 13,
    fontWeight: '700',
    color: Theme.colors.primary,
    flexShrink: 1,
  },
});
