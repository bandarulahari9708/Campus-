import { Ionicons } from '@expo/vector-icons';
import { Link, router } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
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
import { Logo } from '@/components/Logo';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isSupabaseConfigured } from '@/lib/supabase';
import { validateEmail, validatePassword } from '@/lib/validation';
import { sendPasswordResetEmail, signInWithEmail } from '@/services/authService';

export default function LoginScreen() {
  const { enterDemoMode } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [resetModalVisible, setResetModalVisible] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async () => {
    if (!isSupabaseConfigured) {
      showToast('Supabase .env credentials are not configured yet.', 'warning');
      return;
    }

    const emailErr = validateEmail(email);
    if (emailErr) {
      showToast(emailErr, 'error');
      return;
    }
    const passErr = validatePassword(password);
    if (passErr) {
      showToast(passErr, 'error');
      return;
    }

    try {
      setLoading(true);
      await signInWithEmail(email, password);
      showToast('Welcome back to CampusSaathi!', 'success');
      router.replace('/(tabs)/home');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed.';
      if (msg.toLowerCase().includes('email not confirmed')) {
        showToast(
          'Please verify your email link first (or disable Confirm Email in Supabase Auth settings), or use Quick Demo Mode below.',
          'warning'
        );
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    const emailErr = validateEmail(resetEmail);
    if (emailErr) {
      showToast(emailErr, 'error');
      return;
    }
    try {
      setResetLoading(true);
      await sendPasswordResetEmail(resetEmail);
      showToast('Password reset link sent to your email.', 'success');
      setResetModalVisible(false);
      setResetEmail('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not send reset email.', 'error');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <Logo size={72} />
            <Text style={styles.brand}>CampusSaathi</Text>
            <Text style={styles.tagline}>Your Campus, Your Assistant.</Text>
          </View>

          {!isSupabaseConfigured ? (
            <View style={styles.warningBox}>
              <Ionicons name="warning-outline" size={20} color="#B45309" />
              <Text style={styles.warningText}>
                Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_KEY in .env to enable live
                authentication and database features.
              </Text>
            </View>
          ) : null}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Sign In</Text>
            <Text style={styles.cardSubtitle}>
              Access your student dashboard, AI assistant, complaints, and study notes.
            </Text>

            <View style={styles.field}>
              <Text style={styles.label}>College / Student Email</Text>
              <View style={styles.inputRow}>
                <Ionicons name="mail-outline" size={18} color={Theme.colors.textMuted} />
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
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.inputRow}>
                <Ionicons name="lock-closed-outline" size={18} color={Theme.colors.textMuted} />
                <TextInput
                  style={styles.input}
                  placeholder="Enter your password"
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

            <TouchableOpacity
              style={styles.forgotWrap}
              onPress={() => {
                setResetEmail(email);
                setResetModalVisible(true);
              }}>
              <Text style={styles.forgotText}>Forgot Password?</Text>
            </TouchableOpacity>

            <Button title="Login" onPress={handleLogin} loading={loading} />

            <Button
              title="Quick Demo Mode (No Login Required)"
              variant="outline"
              onPress={() => {
                enterDemoMode();
                showToast('Entered Demo Preview Mode.', 'info');
                router.replace('/(tabs)/home');
              }}
            />

            <View style={styles.registerRow}>
              <Text style={styles.registerPrompt}>New student on campus? </Text>
              <Link href="/register" asChild>
                <TouchableOpacity>
                  <Text style={styles.registerLink}>Create Account</Text>
                </TouchableOpacity>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={resetModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reset Password</Text>
            <Text style={styles.modalDesc}>
              Enter your registered email address and we will send you a password reset link.
            </Text>
            <View style={styles.inputRow}>
              <Ionicons name="mail-outline" size={18} color={Theme.colors.textMuted} />
              <TextInput
                style={styles.input}
                placeholder="student@college.edu"
                placeholderTextColor={Theme.colors.textMuted}
                autoCapitalize="none"
                keyboardType="email-address"
                value={resetEmail}
                onChangeText={setResetEmail}
              />
            </View>
            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                onPress={() => setResetModalVisible(false)}
                style={styles.modalBtn}
              />
              <Button
                title="Send Link"
                onPress={handleResetPassword}
                loading={resetLoading}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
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
    flexGrow: 1,
    justifyContent: 'center',
    padding: 20,
    gap: 20,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
  },
  brand: {
    fontSize: 28,
    fontWeight: '800',
    color: Theme.colors.secondary,
    marginTop: 6,
  },
  tagline: {
    fontSize: 14,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  warningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Theme.colors.warningSoft,
    borderColor: Theme.colors.warning,
    borderWidth: 1,
    borderRadius: Theme.radius.md,
    padding: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: Theme.colors.secondary,
    lineHeight: 17,
  },
  card: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.xl,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    padding: 20,
    gap: 14,
    ...Theme.shadow.card,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  cardSubtitle: {
    fontSize: 13,
    color: Theme.colors.textMuted,
    lineHeight: 19,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.secondary,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Theme.colors.background,
    borderWidth: 1,
    borderColor: Theme.colors.border,
    borderRadius: Theme.radius.md,
    paddingHorizontal: 12,
    minHeight: 48,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Theme.colors.secondary,
  },
  forgotWrap: {
    alignSelf: 'flex-end',
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  registerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 4,
  },
  registerPrompt: {
    fontSize: 14,
    color: Theme.colors.textSecondary,
  },
  registerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: Theme.colors.primary,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Theme.colors.surface,
    borderRadius: Theme.radius.lg,
    padding: 20,
    gap: 14,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Theme.colors.secondary,
  },
  modalDesc: {
    fontSize: 13,
    color: Theme.colors.textMuted,
    lineHeight: 19,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalBtn: {
    flex: 1,
  },
});
