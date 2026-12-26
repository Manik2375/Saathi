import React from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeInRight,
  FadeOut,
} from 'react-native-reanimated';

interface ScreenTransitionProps {
  children: React.ReactNode;
  direction?: 'fade' | 'slide';
}

export function ScreenTransition({
  children,
  direction = 'slide',
}: ScreenTransitionProps) {
  const entering =
    direction === 'fade'
      ? FadeIn.duration(360).easing(Easing.out(Easing.cubic))
      : FadeInRight.duration(300).easing(Easing.out(Easing.cubic));

  return (
    <Animated.View
      entering={entering}
      exiting={FadeOut.duration(180)}
      style={styles.container}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
