import type { FirebaseRuntimeConfig } from '../types/vault';

const CONFIG_STORAGE_KEY = 'vaultlens.firebase.config.v1';

export function loadFirebaseConfig(): FirebaseRuntimeConfig | null {
  // 1. Check browser localStorage (judge runtime configuration drawer)
  try {
    const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FirebaseRuntimeConfig>;
      if (parsed.apiKey && parsed.projectId && parsed.appId) {
        return {
          apiKey: parsed.apiKey.trim(),
          authDomain:
            parsed.authDomain?.trim() || `${parsed.projectId.trim()}.firebaseapp.com`,
          projectId: parsed.projectId.trim(),
          storageBucket: parsed.storageBucket?.trim(),
          messagingSenderId: parsed.messagingSenderId?.trim(),
          appId: parsed.appId.trim(),
          recaptchaV3SiteKey: parsed.recaptchaV3SiteKey?.trim() || undefined,
          appCheckDebugToken: Boolean(parsed.appCheckDebugToken),
          cloudModel: parsed.cloudModel?.trim() || 'gemini-2.5-flash',
        };
      }
    }
  } catch {
    // Ignore storage read errors in restricted environments
  }

  // 2. Fallback to build-time Vite environment variables (.env)
  const env = import.meta.env;
  if (
    env.VITE_FIREBASE_API_KEY &&
    env.VITE_FIREBASE_PROJECT_ID &&
    env.VITE_FIREBASE_APP_ID
  ) {
    return {
      apiKey: String(env.VITE_FIREBASE_API_KEY).trim(),
      authDomain:
        String(env.VITE_FIREBASE_AUTH_DOMAIN || '').trim() ||
        `${String(env.VITE_FIREBASE_PROJECT_ID).trim()}.firebaseapp.com`,
      projectId: String(env.VITE_FIREBASE_PROJECT_ID).trim(),
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET
        ? String(env.VITE_FIREBASE_STORAGE_BUCKET).trim()
        : undefined,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID
        ? String(env.VITE_FIREBASE_MESSAGING_SENDER_ID).trim()
        : undefined,
      appId: String(env.VITE_FIREBASE_APP_ID).trim(),
      recaptchaV3SiteKey: env.VITE_FIREBASE_RECAPTCHA_V3_SITE_KEY
        ? String(env.VITE_FIREBASE_RECAPTCHA_V3_SITE_KEY).trim()
        : undefined,
      appCheckDebugToken:
        String(env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN || '').toLowerCase() === 'true',
      cloudModel:
        String(env.VITE_FIREBASE_CLOUD_MODEL || '').trim() || 'gemini-2.5-flash',
    };
  }

  return null;
}

export function saveFirebaseConfig(config: FirebaseRuntimeConfig): void {
  localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(config));
}

export function clearFirebaseConfig(): void {
  localStorage.removeItem(CONFIG_STORAGE_KEY);
}
