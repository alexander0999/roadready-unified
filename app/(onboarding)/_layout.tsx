import { Stack } from 'expo-router';
import React from 'react';

/** Native country → category → languages → date → optional RevenueCat paywall. */
export default function OnboardingLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
