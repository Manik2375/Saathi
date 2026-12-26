import React, { useCallback, useEffect, useState } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ScreenTransition } from './src/components/ScreenTransition';
import {
  addSharedItemsListener,
  getPendingSharedItemsAsync,
} from './modules/saathi-share';
import { DevInspectorScreen } from './src/screens/DevInspectorScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { LanguageScreen } from './src/screens/LanguageScreen';
import { PermissionsScreen } from './src/screens/PermissionsScreen';
import { WelcomeScreen } from './src/screens/WelcomeScreen';
import {
  DEFAULT_PERMISSIONS,
  loadOnboardingDone,
  loadSavedLanguage,
  loadSavedPermissions,
  saveLanguage,
  saveOnboardingDone,
  savePermissions,
} from './src/services/mockAssistant';
import { colors } from './src/theme/tokens';
import type {
  LanguageCode,
  PermissionKey,
  PermissionsMap,
  ScreenName,
} from './src/types/assistant';

void SplashScreen.preventAutoHideAsync();

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<ScreenName>('welcome');
  const [returnToHome, setReturnToHome] = useState(false);
  const [devMode, setDevMode] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageCode | null>(null);
  const [permissions, setPermissions] = useState<PermissionsMap>(DEFAULT_PERMISSIONS);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      const [savedLang, savedPerms, onboardingDone, pendingShares] = await Promise.all([
        loadSavedLanguage(),
        loadSavedPermissions(),
        loadOnboardingDone(),
        getPendingSharedItemsAsync(),
      ]);

      if (!active) return;

      setSelectedLanguage(savedLang);
      setPermissions(savedPerms);
      if (pendingShares.length > 0 || (onboardingDone && savedLang)) {
        setScreen('home');
      }
      setHydrated(true);
      await SplashScreen.hideAsync();
    }

    void hydrate();

    const shareSubscription = addSharedItemsListener(() => {
      if (active) {
        setReturnToHome(false);
        setScreen('home');
      }
    });

    return () => {
      active = false;
      shareSubscription?.remove();
    };
  }, []);

  const handleBack = useCallback(() => {
    if (screen === 'dev') {
      setScreen('home');
      return true;
    }
    if (screen === 'language') {
      if (returnToHome) {
        setReturnToHome(false);
        setScreen('home');
      } else {
        setScreen('welcome');
      }
      return true;
    }
    if (screen === 'permissions') {
      if (returnToHome) {
        setReturnToHome(false);
        setScreen('home');
      } else {
        setScreen('language');
      }
      return true;
    }
    return false;
  }, [returnToHome, screen]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => subscription.remove();
  }, [handleBack]);

  const handleSelectLanguage = useCallback((code: LanguageCode) => {
    setSelectedLanguage(code);
    void saveLanguage(code);
  }, []);

  const handleLanguageContinue = useCallback(() => {
    if (!selectedLanguage) return;
    void saveLanguage(selectedLanguage);
    if (returnToHome) {
      setReturnToHome(false);
      setScreen('home');
      return;
    }
    setScreen('permissions');
  }, [returnToHome, selectedLanguage]);

  const handleSetPermission = useCallback((key: PermissionKey, granted: boolean) => {
    setPermissions((prev) => {
      if (prev[key] === granted) return prev;
      const next = { ...prev, [key]: granted };
      void savePermissions(next);
      return next;
    });
  }, []);

  const handleTogglePermission = useCallback((key: PermissionKey) => {
    setPermissions((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      void savePermissions(next);
      return next;
    });
  }, []);

  const handleAllowAndContinue = useCallback(() => {
    void saveOnboardingDone(true);
    setReturnToHome(false);
    setScreen('home');
  }, []);

  const handleSkipPermissions = useCallback(() => {
    void saveOnboardingDone(true);
    setReturnToHome(false);
    setScreen('home');
  }, []);

  const handleChangeLanguageFromHome = useCallback(() => {
    setReturnToHome(true);
    setScreen('language');
  }, []);

  const handleOpenPermissionsFromHome = useCallback(() => {
    setReturnToHome(true);
    setScreen('permissions');
  }, []);

  const handleRestartOnboarding = useCallback(() => {
    setReturnToHome(false);
    void saveOnboardingDone(false);
    setScreen('welcome');
  }, []);

  if (!hydrated) {
    return (
      <SafeAreaProvider>
        <View style={styles.root}>
          <StatusBar style="dark" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        <StatusBar style="dark" />

        {screen === 'welcome' ? (
          <ScreenTransition key="welcome" direction="fade">
            <WelcomeScreen
              languageCode={selectedLanguage}
              onGetStarted={() => setScreen('language')}
            />
          </ScreenTransition>
        ) : null}

        {screen === 'language' ? (
          <ScreenTransition key="language" direction="slide">
            <LanguageScreen
              selectedLanguage={selectedLanguage}
              onSelectLanguage={handleSelectLanguage}
              onContinue={handleLanguageContinue}
              onBack={handleBack}
              isSwitching={returnToHome}
            />
          </ScreenTransition>
        ) : null}

        {screen === 'permissions' ? (
          <ScreenTransition key="permissions" direction="slide">
            <PermissionsScreen
              languageCode={selectedLanguage}
              permissions={permissions}
              onSetPermission={handleSetPermission}
              onTogglePermission={handleTogglePermission}
              onAllowAndContinue={handleAllowAndContinue}
              onSkip={handleSkipPermissions}
              onBack={handleBack}
            />
          </ScreenTransition>
        ) : null}

        {screen === 'home' ? (
          <ScreenTransition key="home" direction="fade">
            <HomeScreen
              languageCode={selectedLanguage}
              devMode={devMode}
              onToggleDevMode={() => setDevMode((prev) => !prev)}
              onOpenDevInspector={() => setScreen('dev')}
              onChangeLanguage={handleChangeLanguageFromHome}
              onOpenPermissions={handleOpenPermissionsFromHome}
              onRestartOnboarding={handleRestartOnboarding}
            />
          </ScreenTransition>
        ) : null}

        {screen === 'dev' ? (
          <ScreenTransition key="dev" direction="slide">
            <DevInspectorScreen onBack={() => setScreen('home')} />
          </ScreenTransition>
        ) : null}
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
});
