import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, StyleSheet, Text, View } from 'react-native';
import { Logo } from '@/components/Logo';
import { Theme } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';

export default function SplashRoute() {
  const { session, isLoading } = useAuth();
  const scaleAnim = useRef(new Animated.Value(0.86)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 70,
        useNativeDriver: true,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
    ]).start();
  }, [opacityAnim, scaleAnim]);

  useEffect(() => {
    if (isLoading) return;
    const timer = setTimeout(() => {
      if (session) {
        router.replace('/(tabs)/home');
      } else {
        router.replace('/login');
      }
    }, 1100);

    return () => clearTimeout(timer);
  }, [isLoading, session]);

  return (
    <LinearGradient colors={['#EFF6FF', '#FFFFFF', '#F8FAFC']} style={styles.container}>
      <Animated.View
        style={[
          styles.centerBlock,
          { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
        ]}>
        <View style={styles.logoHalo}>
          <Logo size={96} />
        </View>
        <Text style={styles.title}>CampusSaathi</Text>
        <Text style={styles.tagline}>Your Campus, Your Assistant.</Text>
      </Animated.View>

      <View style={styles.loaderWrap}>
        <ActivityIndicator size="large" color={Theme.colors.primary} />
        <Text style={styles.loadingText}>Preparing your campus workspace...</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 72,
    paddingHorizontal: 24,
  },
  centerBlock: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
  },
  logoHalo: {
    padding: 14,
    borderRadius: 32,
    backgroundColor: Theme.colors.white,
    ...Theme.shadow.elevated,
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Theme.colors.secondary,
    letterSpacing: -0.5,
    marginTop: 6,
  },
  tagline: {
    fontSize: 15,
    fontWeight: '600',
    color: Theme.colors.primary,
  },
  loaderWrap: {
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: Theme.colors.textMuted,
    fontWeight: '500',
  },
});
