import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';

interface LoadingProps {
  label?: string;
  fullScreen?: boolean;
}

export function Loading({ label = 'Loading...', fullScreen = false }: LoadingProps) {
  return (
    <View style={[styles.container, fullScreen && styles.fullScreen]}>
      <ActivityIndicator size="large" color={Theme.colors.primary} />
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fullScreen: {
    flex: 1,
    backgroundColor: Theme.colors.background,
  },
  label: {
    fontSize: 14,
    color: Theme.colors.textMuted,
    fontWeight: '500',
  },
});
