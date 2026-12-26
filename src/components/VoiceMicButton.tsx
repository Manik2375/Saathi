import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import * as Haptics from 'expo-haptics';
import { Feather } from '@expo/vector-icons';
import { colors } from '../theme/tokens';
import type { AssistantState } from '../types/assistant';

interface VoiceMicButtonProps {
  state: AssistantState;
  audioLevel?: number;
  speakLabel: string;
  stopLabel: string;
  onPress: () => void;
}

const CONTAINER_SIZE = 286;
const BUTTON_SIZE = 164;
const RING_BASE_SIZE = 164;

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function WaveformBars() {
  const bar1 = useSharedValue(0.32);
  const bar2 = useSharedValue(0.64);
  const bar3 = useSharedValue(1.0);
  const bar4 = useSharedValue(0.56);
  const bar5 = useSharedValue(0.38);

  useEffect(() => {
    const animateBar = (
      sv: { value: number },
      min: number,
      max: number,
      duration: number,
      delay: number
    ) => {
      sv.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(max, { duration, easing: Easing.inOut(Easing.ease) }),
            withTiming(min, { duration, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
    };

    animateBar(bar1, 0.28, 0.88, 340, 0);
    animateBar(bar2, 0.36, 1.0, 300, 80);
    animateBar(bar3, 0.32, 0.96, 360, 160);
    animateBar(bar4, 0.36, 1.0, 320, 110);
    animateBar(bar5, 0.28, 0.82, 370, 50);

    return () => {
      cancelAnimation(bar1);
      cancelAnimation(bar2);
      cancelAnimation(bar3);
      cancelAnimation(bar4);
      cancelAnimation(bar5);
    };
  }, [bar1, bar2, bar3, bar4, bar5]);

  const s1 = useAnimatedStyle(() => ({ transform: [{ scaleY: bar1.value }] }));
  const s2 = useAnimatedStyle(() => ({ transform: [{ scaleY: bar2.value }] }));
  const s3 = useAnimatedStyle(() => ({ transform: [{ scaleY: bar3.value }] }));
  const s4 = useAnimatedStyle(() => ({ transform: [{ scaleY: bar4.value }] }));
  const s5 = useAnimatedStyle(() => ({ transform: [{ scaleY: bar5.value }] }));

  return (
    <View style={styles.waveformRow}>
      <Animated.View style={[styles.waveBar, styles.waveBarOuter, s1]} />
      <Animated.View style={[styles.waveBar, styles.waveBarMid, s2]} />
      <Animated.View style={[styles.waveBar, styles.waveBarCenter, s3]} />
      <Animated.View style={[styles.waveBar, styles.waveBarMid, s4]} />
      <Animated.View style={[styles.waveBar, styles.waveBarOuter, s5]} />
    </View>
  );
}

function ThinkingDots() {
  const d1 = useSharedValue(0.4);
  const d2 = useSharedValue(0.4);
  const d3 = useSharedValue(0.4);

  useEffect(() => {
    const animateDot = (sv: { value: number }, delay: number) => {
      sv.value = withDelay(
        delay,
        withRepeat(
          withSequence(
            withTiming(1, { duration: 340, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.32, { duration: 340, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
    };
    animateDot(d1, 0);
    animateDot(d2, 150);
    animateDot(d3, 300);

    return () => {
      cancelAnimation(d1);
      cancelAnimation(d2);
      cancelAnimation(d3);
    };
  }, [d1, d2, d3]);

  const a1 = useAnimatedStyle(() => ({
    opacity: d1.value,
    transform: [{ scale: 0.8 + d1.value * 0.3 }],
  }));
  const a2 = useAnimatedStyle(() => ({
    opacity: d2.value,
    transform: [{ scale: 0.8 + d2.value * 0.3 }],
  }));
  const a3 = useAnimatedStyle(() => ({
    opacity: d3.value,
    transform: [{ scale: 0.8 + d3.value * 0.3 }],
  }));

  return (
    <View style={styles.dotsRow}>
      <Animated.View style={[styles.dot, a1]} />
      <Animated.View style={[styles.dot, a2]} />
      <Animated.View style={[styles.dot, a3]} />
    </View>
  );
}

export function VoiceMicButton({
  state,
  audioLevel = 0,
  speakLabel,
  stopLabel,
  onPress,
}: VoiceMicButtonProps) {
  const pressScale = useSharedValue(1);
  const buttonScale = useSharedValue(1);
  const meterScale = useSharedValue(1);

  // Soft dual ambient breathing halos
  const idleInnerScale = useSharedValue(1);
  const idleInnerOpacity = useSharedValue(0.32);
  const idleOuterScale = useSharedValue(1.1);
  const idleOuterOpacity = useSharedValue(0.14);

  // Listening concentric pulse rings
  const pulse1Scale = useSharedValue(1);
  const pulse1Opacity = useSharedValue(0);
  const pulse2Scale = useSharedValue(1);
  const pulse2Opacity = useSharedValue(0);

  // Thinking rotation ring
  const spinnerAngle = useSharedValue(0);
  const spinnerOpacity = useSharedValue(0);

  // Speaking soft halo
  const speakHaloScale = useSharedValue(1);
  const speakHaloOpacity = useSharedValue(0);

  useEffect(() => {
    if (state === 'listening') {
      meterScale.value = withSpring(1.08 + audioLevel * 0.5, {
        damping: 14,
        stiffness: 220,
      });
    } else {
      meterScale.value = withTiming(1, { duration: 200 });
    }
  }, [audioLevel, meterScale, state]);

  useEffect(() => {
    cancelAnimation(buttonScale);
    cancelAnimation(idleInnerScale);
    cancelAnimation(idleInnerOpacity);
    cancelAnimation(idleOuterScale);
    cancelAnimation(idleOuterOpacity);
    cancelAnimation(pulse1Scale);
    cancelAnimation(pulse1Opacity);
    cancelAnimation(pulse2Scale);
    cancelAnimation(pulse2Opacity);
    cancelAnimation(spinnerAngle);
    cancelAnimation(spinnerOpacity);
    cancelAnimation(speakHaloScale);
    cancelAnimation(speakHaloOpacity);

    if (state === 'idle') {
      buttonScale.value = withSpring(1, { damping: 14, stiffness: 180 });
      pulse1Opacity.value = withTiming(0, { duration: 220 });
      pulse2Opacity.value = withTiming(0, { duration: 220 });
      spinnerOpacity.value = withTiming(0, { duration: 220 });
      speakHaloOpacity.value = withTiming(0, { duration: 220 });

      idleInnerScale.value = 1.02;
      idleInnerOpacity.value = 0.28;
      idleInnerScale.value = withRepeat(
        withSequence(
          withTiming(1.18, { duration: 2300, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.02, { duration: 2300, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      idleInnerOpacity.value = withRepeat(
        withSequence(
          withTiming(0.44, { duration: 2300, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.18, { duration: 2300, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );

      idleOuterScale.value = 1.12;
      idleOuterOpacity.value = 0.12;
      idleOuterScale.value = withDelay(
        650,
        withRepeat(
          withSequence(
            withTiming(1.38, { duration: 2700, easing: Easing.inOut(Easing.ease) }),
            withTiming(1.12, { duration: 2700, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
      idleOuterOpacity.value = withDelay(
        650,
        withRepeat(
          withSequence(
            withTiming(0.22, { duration: 2700, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.06, { duration: 2700, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          false
        )
      );
    } else if (state === 'listening') {
      idleInnerOpacity.value = withTiming(0, { duration: 180 });
      idleOuterOpacity.value = withTiming(0, { duration: 180 });
      spinnerOpacity.value = withTiming(0, { duration: 180 });
      speakHaloOpacity.value = withTiming(0, { duration: 180 });
      buttonScale.value = withSpring(1.03, { damping: 12, stiffness: 200 });

      pulse1Scale.value = 1;
      pulse1Opacity.value = 0.48;
      pulse1Scale.value = withRepeat(
        withTiming(1.70, { duration: 1700, easing: Easing.out(Easing.cubic) }),
        -1,
        false
      );
      pulse1Opacity.value = withRepeat(
        withTiming(0, { duration: 1700, easing: Easing.out(Easing.cubic) }),
        -1,
        false
      );

      pulse2Scale.value = 1;
      pulse2Opacity.value = 0;
      pulse2Scale.value = withDelay(
        850,
        withRepeat(
          withTiming(1.70, { duration: 1700, easing: Easing.out(Easing.cubic) }),
          -1,
          false
        )
      );
      pulse2Opacity.value = withDelay(
        850,
        withRepeat(
          withSequence(
            withTiming(0.40, { duration: 1 }),
            withTiming(0, { duration: 1699, easing: Easing.out(Easing.cubic) })
          ),
          -1,
          false
        )
      );
    } else if (state === 'thinking') {
      idleInnerOpacity.value = withTiming(0, { duration: 180 });
      idleOuterOpacity.value = withTiming(0, { duration: 180 });
      pulse1Opacity.value = withTiming(0, { duration: 180 });
      pulse2Opacity.value = withTiming(0, { duration: 180 });
      speakHaloOpacity.value = withTiming(0, { duration: 180 });
      buttonScale.value = withSpring(0.97, { damping: 16, stiffness: 220 });

      spinnerAngle.value = 0;
      spinnerOpacity.value = withTiming(1, { duration: 220 });
      spinnerAngle.value = withRepeat(
        withTiming(360, { duration: 1050, easing: Easing.linear }),
        -1,
        false
      );
    } else if (state === 'speaking') {
      idleInnerOpacity.value = withTiming(0, { duration: 180 });
      idleOuterOpacity.value = withTiming(0, { duration: 180 });
      pulse1Opacity.value = withTiming(0, { duration: 180 });
      pulse2Opacity.value = withTiming(0, { duration: 180 });
      spinnerOpacity.value = withTiming(0, { duration: 180 });

      buttonScale.value = withRepeat(
        withSequence(
          withTiming(1.045, { duration: 420, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.985, { duration: 420, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      speakHaloScale.value = 1.05;
      speakHaloOpacity.value = 0.28;
      speakHaloScale.value = withRepeat(
        withSequence(
          withTiming(1.26, { duration: 420, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.06, { duration: 420, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
      speakHaloOpacity.value = withRepeat(
        withSequence(
          withTiming(0.46, { duration: 420, easing: Easing.inOut(Easing.ease) }),
          withTiming(0.16, { duration: 420, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        false
      );
    }
  }, [
    state,
    buttonScale,
    idleInnerScale,
    idleInnerOpacity,
    idleOuterScale,
    idleOuterOpacity,
    pulse1Scale,
    pulse1Opacity,
    pulse2Scale,
    pulse2Opacity,
    spinnerAngle,
    spinnerOpacity,
    speakHaloScale,
    speakHaloOpacity,
  ]);

  const idleInnerStyle = useAnimatedStyle(() => ({
    opacity: idleInnerOpacity.value,
    transform: [{ scale: idleInnerScale.value }],
  }));

  const idleOuterStyle = useAnimatedStyle(() => ({
    opacity: idleOuterOpacity.value,
    transform: [{ scale: idleOuterScale.value }],
  }));

  const meterHaloStyle = useAnimatedStyle(() => ({
    opacity: state === 'listening' ? 0.30 : 0,
    transform: [{ scale: meterScale.value }],
  }));

  const pulse1Style = useAnimatedStyle(() => ({
    opacity: pulse1Opacity.value,
    transform: [{ scale: pulse1Scale.value }],
  }));

  const pulse2Style = useAnimatedStyle(() => ({
    opacity: pulse2Opacity.value,
    transform: [{ scale: pulse2Scale.value }],
  }));

  const spinnerStyle = useAnimatedStyle(() => ({
    opacity: spinnerOpacity.value,
    transform: [{ rotate: `${spinnerAngle.value}deg` }],
  }));

  const speakHaloStyle = useAnimatedStyle(() => ({
    opacity: speakHaloOpacity.value,
    transform: [{ scale: speakHaloScale.value }],
  }));

  const buttonAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value * pressScale.value }],
  }));

  const handlePressIn = () => {
    pressScale.value = withSpring(0.92, { damping: 14, stiffness: 320 });
  };

  const handlePressOut = () => {
    pressScale.value = withSpring(1, { damping: 12, stiffness: 260 });
  };

  const handlePress = () => {
    void Haptics.impactAsync(
      state === 'idle'
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light
    );
    onPress();
  };

  const gradientColors: [string, string, string] =
    state === 'listening'
      ? ['#DC6654', '#BD4237', '#9B2F26']
      : state === 'speaking'
        ? ['#3A9B70', '#247A53', '#1B5C3F']
        : ['#E69E84', '#C86D51', '#A84E35'];

  const shadowColor =
    state === 'listening'
      ? '#BD4237'
      : state === 'speaking'
        ? '#247A53'
        : '#C86D51';

  return (
    <View style={styles.stage}>
      <Animated.View style={[styles.ring, styles.idleOuterRing, idleOuterStyle]} />
      <Animated.View style={[styles.ring, styles.idleInnerRing, idleInnerStyle]} />
      <Animated.View style={[styles.ring, styles.meterHalo, meterHaloStyle]} />
      <Animated.View style={[styles.ring, styles.pulseRing, pulse1Style]} />
      <Animated.View style={[styles.ring, styles.pulseRing, pulse2Style]} />
      <Animated.View style={[styles.ring, styles.speakHalo, speakHaloStyle]} />
      <Animated.View style={[styles.spinnerRing, spinnerStyle]} />

      {/* Outer refined hairline cradle */}
      <View style={styles.outerCradle} />

      <AnimatedPressable
        accessibilityRole="button"
        accessibilityLabel={state === 'idle' ? speakLabel : stopLabel}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.orbShadow,
          { shadowColor },
          buttonAnimatedStyle,
        ]}
      >
        <LinearGradient
          colors={gradientColors}
          start={{ x: 0.22, y: 0.06 }}
          end={{ x: 0.82, y: 0.94 }}
          style={styles.micButton}
        >
          <View style={styles.glassHighlight} />
          <View style={styles.innerRim} />

          {state === 'speaking' ? (
            <WaveformBars />
          ) : state === 'thinking' ? (
            <ThinkingDots />
          ) : state === 'listening' ? (
            <View style={styles.stopSquare} />
          ) : (
            <Feather name="mic" size={58} color={colors.white} />
          )}
        </LinearGradient>
      </AnimatedPressable>
    </View>
  );
}

const styles = StyleSheet.create({
  stage: {
    width: CONTAINER_SIZE,
    height: CONTAINER_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: RING_BASE_SIZE,
    height: RING_BASE_SIZE,
    borderRadius: RING_BASE_SIZE / 2,
  },
  outerCradle: {
    position: 'absolute',
    width: BUTTON_SIZE + 22,
    height: BUTTON_SIZE + 22,
    borderRadius: (BUTTON_SIZE + 22) / 2,
    backgroundColor: 'rgba(255, 255, 255, 0.52)',
    borderWidth: 1,
    borderColor: 'rgba(20, 20, 20, 0.05)',
  },
  idleOuterRing: {
    backgroundColor: colors.accentHaloSoft,
  },
  idleInnerRing: {
    backgroundColor: colors.accentHalo,
    borderWidth: 1,
    borderColor: 'rgba(200, 109, 81, 0.28)',
  },
  meterHalo: {
    backgroundColor: '#C84B3E',
  },
  pulseRing: {
    borderWidth: 2,
    borderColor: '#BD4237',
    backgroundColor: 'rgba(189, 66, 55, 0.11)',
  },
  speakHalo: {
    backgroundColor: 'rgba(36, 122, 83, 0.24)',
  },
  spinnerRing: {
    position: 'absolute',
    width: BUTTON_SIZE + 34,
    height: BUTTON_SIZE + 34,
    borderRadius: (BUTTON_SIZE + 34) / 2,
    borderWidth: 3.5,
    borderTopColor: colors.accent,
    borderRightColor: colors.accentSoft,
    borderBottomColor: 'rgba(200, 109, 81, 0.08)',
    borderLeftColor: 'rgba(200, 109, 81, 0.08)',
  },
  orbShadow: {
    borderRadius: BUTTON_SIZE / 2,
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.32,
    shadowRadius: 30,
    elevation: 12,
  },
  micButton: {
    width: BUTTON_SIZE,
    height: BUTTON_SIZE,
    borderRadius: BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.42)',
  },
  glassHighlight: {
    position: 'absolute',
    top: -22,
    left: 20,
    right: 20,
    height: 78,
    borderRadius: 52,
    backgroundColor: 'rgba(255, 255, 255, 0.19)',
  },
  innerRim: {
    position: 'absolute',
    top: 8,
    left: 8,
    right: 8,
    bottom: 8,
    borderRadius: (BUTTON_SIZE - 16) / 2,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
  },
  stopSquare: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.white,
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 54,
  },
  waveBar: {
    width: 7,
    borderRadius: 99,
    backgroundColor: colors.white,
  },
  waveBarOuter: {
    height: 28,
  },
  waveBarMid: {
    height: 42,
  },
  waveBarCenter: {
    height: 54,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  dot: {
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: colors.white,
  },
});
