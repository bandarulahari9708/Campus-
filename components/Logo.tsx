import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop, Text as SvgText } from 'react-native-svg';

interface LogoProps {
  size?: number;
}

/**
 * Custom CampusSaathi emblem featuring a campus shield, graduation cap accent, and "CS" initials.
 */
export function Logo({ size = 76 }: LogoProps) {
  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <LinearGradient id="csGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0%" stopColor="#2563EB" />
            <Stop offset="100%" stopColor="#1D4ED8" />
          </LinearGradient>
        </Defs>
        {/* Rounded Campus Shield */}
        <Rect x="6" y="6" width="88" height="88" rx="24" fill="url(#csGrad)" />
        {/* Graduation Cap Symbol above CS */}
        <Path
          d="M50 18 L76 28 L50 38 L24 28 Z"
          fill="#FFFFFF"
          opacity={0.95}
        />
        <Path
          d="M34 33 L34 42 C34 45 41 48 50 48 C59 48 66 45 66 42 L66 33 L50 39 Z"
          fill="#DBEAFE"
        />
        <Path d="M74 29 L74 42" stroke="#F59E0B" strokeWidth="2.8" strokeLinecap="round" />
        {/* CS Initials */}
        <SvgText
          x="50"
          y="78"
          fill="#FFFFFF"
          fontSize="31"
          fontWeight="bold"
          textAnchor="middle"
          letterSpacing="1.5">
          CS
        </SvgText>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
