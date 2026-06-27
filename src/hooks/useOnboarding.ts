/**
 * useOnboarding
 * Persists "has the user completed onboarding" using expo-secure-store
 * so the flow only ever shows once per install. Exposes a loading
 * flag so the root layout can avoid a flash of the wrong screen
 * while the value is being read.
 */
import { useCallback, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { ONBOARDING_STORAGE_KEY } from "@/constants/onboarding";

type OnboardingState = {
  /** true once the SecureStore read has completed */
  isReady: boolean;
  /** true if the user has already completed onboarding */
  hasSeenOnboarding: boolean;
  /** call when the user finishes onboarding (taps Get Started) */
  completeOnboarding: () => Promise<void>;
  /** dev/test helper to reset the flag */
  resetOnboarding: () => Promise<void>;
};

export function useOnboarding(): OnboardingState {
  const [isReady, setIsReady] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadFlag() {
      try {
        const value = await SecureStore.getItemAsync(ONBOARDING_STORAGE_KEY);
        if (isMounted) {
          setHasSeenOnboarding(value === "true");
        }
      } catch (error) {
        // If secure storage fails for any reason, fail safe by showing
        // onboarding rather than crashing the app.
        console.warn("useOnboarding: failed to read flag", error);
      } finally {
        if (isMounted) setIsReady(true);
      }
    }

    loadFlag();
    return () => {
      isMounted = false;
    };
  }, []);

  const completeOnboarding = useCallback(async () => {
    try {
      await SecureStore.setItemAsync(ONBOARDING_STORAGE_KEY, "true");
      setHasSeenOnboarding(true);
    } catch (error) {
      console.warn("useOnboarding: failed to persist flag", error);
    }
  }, []);

  const resetOnboarding = useCallback(async () => {
    try {
      await SecureStore.deleteItemAsync(ONBOARDING_STORAGE_KEY);
      setHasSeenOnboarding(false);
    } catch (error) {
      console.warn("useOnboarding: failed to reset flag", error);
    }
  }, []);

  return { isReady, hasSeenOnboarding, completeOnboarding, resetOnboarding };
}
