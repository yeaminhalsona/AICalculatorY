import { useEffect } from 'react';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import type { RouteId } from '../types/calculator';

interface BackButtonOptions {
  route: RouteId;
  searchOpen: boolean;
  mobileMenuOpen: boolean;
  onCloseSearch: () => void;
  onCloseMenu: () => void;
  onNavigateHome: () => void;
}

/**
 * Handles Android hardware/gesture back navigation when running inside Capacitor.
 * Safely ignored on desktop & mobile web browsers.
 */
export function useAndroidBackButton({
  route,
  searchOpen,
  mobileMenuOpen,
  onCloseSearch,
  onCloseMenu,
  onNavigateHome,
  enabled = true,
}: BackButtonOptions & { enabled?: boolean }): void {
  useEffect(() => {
    if (!enabled || !Capacitor.isNativePlatform()) return;

    let handlePromise = CapApp.addListener('backButton', ({ canGoBack }) => {
      if (searchOpen) {
        onCloseSearch();
        return;
      }
      if (mobileMenuOpen) {
        onCloseMenu();
        return;
      }
      if (route !== 'home') {
        onNavigateHome();
        return;
      }
      if (canGoBack) {
        window.history.back();
        return;
      }
      void CapApp.exitApp();
    });

    return () => {
      void handlePromise.then((h) => h.remove());
    };
  }, [route, searchOpen, mobileMenuOpen, onCloseSearch, onCloseMenu, onNavigateHome]);
}
