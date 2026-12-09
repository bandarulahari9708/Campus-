import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/Button';
import { Header } from '@/components/Header';
import { Theme } from '@/constants/theme';
import { useToast } from '@/context/ToastContext';
import { STUDY_YEARS, validateRegistrationInput } from '@/lib/validation';
import { signUpStudent } from '@/services/authService';

export default function RegisterScreen() {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [collegeName, setCollegeName] = useState('');
  const [department, setDepartment] = useState('');
  const [studyYear, setStudyYear] = useState<string>(STUDY_YEARS[0]);
  const [studentId, setStudentId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async () => {
    const validationError = validateRegistrationInput({
      fullName,
      email,
      password,
      collegeName,
      department,
      studyYear,
      studentId,
    });
    if (validationError) {
      showToast(validationError, 'error');
      return;
    }

    try {
      setLoading(true);
      const data = await signUpStudent({
        fullName,
        email,
        password,
        collegeName,
        department,
        studyYear,
        studentId,
      });

      if (data.session) {
        showToast('Account created! Welcome to CampusSaathi.', 'success');
        router.replace('/(tabs)/home');
      } else {
        showToast(
          'Registration successful! Check your email to verify your account, then log in.',
          'success'
        );
        router.replace('/login');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Header title="Student Registration" subtitle="Create your CampusSaathi profile" showBack />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.card}>
            <View style={styles.field}>
              <Text style={styles.label}>Full Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. Sai Charan Reddy"
                placeholderTextColor={Theme.colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Email Address</Text>
              <TextInput
                style={styles.input}
                placeholder="student@college.edu"
                placeholderTextColor={Theme.colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password (min. 6 characters)</Text>
              <View style={styles.passwordWrap}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Create a secure password"
                  placeholderTextColor={Theme.colors.textMuted}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <TouchableOpacity onPress={() => setShowPassword((prev) => !prev)}>
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={Theme.colors.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>College Name</Text>
              <TextInput
                style={styles.input}
                placeholder="e.g. JNTU College of Engineering"
                placeholderTextColor={Theme.colors.textMuted}
                value={collegeName}
                onChangeText={setCollegeName}
              />
            </View>

            <View style={styles.row}>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Department</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. CSE"
                  placeholderTextColor={Theme.colors.textMuted}
                  value={department}
                  onChangeText={setDepartment}
                />
              </View>
              <View style={[styles.field, styles.half]}>
                <Text style={styles.label}>Student ID</Text>
                <TextInput
                  style={styles.input}
                  placeholder="e.g. 23CS104"
                  placeholderTextColor={Theme.colors.textMuted}
                  autoCapitalize="characters"
                  value={studentId}
                  onChangeText={setStudentId}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Year of Study</Text>
              <View style={styles.chipGrid}>
                {STUDY_YEARS.map((yr) => {
                  const selected = studyYear === yr;
                  return (
                    <TouchableOpacity
                      key={yr}
                      onPress={() => setStudyYear(yr)}
                      style={[styles.chip, selected && styles.chipSelected]}>
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {yr}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <Button title="Create Student Account" onPress={handleRegister} loading={loading} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    padding: 16,
    paddingBottom: 36,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 18,
    gap: 14,
    ...Theme.shadow.card,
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
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    fontSize: 15,
    color: Theme.colors.secondary,
  },
  passwordWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 46,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    gap: 8,
  },
  passwordInput: {
    flex: 1,
    fontSize: 15,
    color: Theme.colors.secondary,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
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
    fontWeight: '600',
    color: Theme.colors.textSecondary,
  },
  chipTextSelected: {
    color: Theme.colors.primary,
    fontWeight: '700',
  },
});
