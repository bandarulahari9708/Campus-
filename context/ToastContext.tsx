import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '@/constants/theme';
import { ToastMessage } from '@/types';

interface ToastContextValue {
  showToast: (message: string, type?: ToastMessage['type']) => void;
}

const ToastContext = createContext<ToastContextValue>({
  showToast: () => {},
});

const TOAST_STYLES: Record<
  ToastMessage['type'],
  { bg: string; border: string; icon: keyof typeof Ionicons.glyphMap; color: string }
> = {
  success: {
    bg: Theme.colors.successSoft,
    border: Theme.colors.success,
    icon: 'checkmark-circle',
    color: Theme.colors.success,
  },
  error: {
    bg: Theme.colors.errorSoft,
    border: Theme.colors.error,
    icon: 'alert-circle',
    color: Theme.colors.error,
  },
  warning: {
    bg: Theme.colors.warningSoft,
    border: Theme.colors.warning,
    icon: 'warning',
    color: '#B45309',
  },
  info: {
    bg: Theme.colors.infoSoft,
    border: Theme.colors.info,
    icon: 'information-circle',
    color: Theme.colors.info,
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [fadeAnim] = useState(() => new Animated.Value(0));
  const insets = useSafeAreaInsets();

  const hideToast = useCallback(() => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setToast(null));
  }, [fadeAnim]);

  const showToast = useCallback(
    (message: string, type: ToastMessage['type'] = 'info') => {
      const id = String(Date.now());
      setToast({ id, message, type });
      fadeAnim.setValue(0);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 220,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        setToast((current) => {
          if (current?.id === id) {
            Animated.timing(fadeAnim, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }).start(() => setToast(null));
          }
          return current;
        });
      }, 3200);
    },
    [fadeAnim]
  );

  const styleCfg = toast ? TOAST_STYLES[toast.type] : null;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && styleCfg && (
        <Animated.View
          pointerEvents="box-none"
          style={[
            styles.wrapper,
            { top: Math.max(insets.top + 8, 16), opacity: fadeAnim },
          ]}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={hideToast}
            style={[
              styles.banner,
              { backgroundColor: styleCfg.bg, borderColor: styleCfg.border },
            ]}>
            <Ionicons name={styleCfg.icon} size={20} color={styleCfg.color} />
            <Text style={[styles.text, { color: Theme.colors.secondary }]} numberOfLines={3}>
              {toast.message}
            </Text>
            <Ionicons name="close" size={18} color={Theme.colors.textMuted} />
          </TouchableOpacity>
        </Animated.View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 9999,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: Theme.radius.md,
    borderWidth: 1,
    ...Theme.shadow.card,
  },
  text: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
});
