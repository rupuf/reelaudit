"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { AccessState, LanguageMode, PublicSettings, UserPublic } from "@/types/audit";

const API_KEY_STORAGE = "reelaudit_gemini_api_key";

interface AuthContextValue {
  user: UserPublic | null;
  access: AccessState | null;
  publicSettings: PublicSettings;
  loading: boolean;
  language: LanguageMode;
  setLanguage: (lang: LanguageMode) => void;
  apiKey: string;
  saveApiKey: (key: string) => void;
  refreshAuth: () => Promise<void>;
  logout: () => Promise<void>;
}

const DEFAULT_PUBLIC: PublicSettings = {
  siteName: "ReelAudit",
  trialDays: 0,
  starterPriceInr: 299,
  proPriceInr: 499,
  monthlyPriceInr: 299,
  trialAuditLimit: 0,
  razorpayConfigured: false,
  razorpayMode: "test",
  geminiConfigured: false,
  announcementBanner: "Starter Plan ₹299/mo & Pro Plan ₹499/mo — Unlock full creator retention & viral SEO tools today.",
  supportEmail: "support@reelaudit.ai",
};

const AuthContext = createContext<AuthContextValue>({
  user: null,
  access: null,
  publicSettings: DEFAULT_PUBLIC,
  loading: true,
  language: "Hinglish",
  setLanguage: () => {},
  apiKey: "",
  saveApiKey: () => {},
  refreshAuth: async () => {},
  logout: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserPublic | null>(null);
  const [access, setAccess] = useState<AccessState | null>(null);
  const [publicSettings, setPublicSettings] = useState<PublicSettings>(DEFAULT_PUBLIC);
  const [loading, setLoading] = useState(true);
  const [language, setLanguage] = useState<LanguageMode>("Hinglish");
  const [apiKey, setApiKey] = useState("");

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user || null);
        setAccess(data.access || null);
        if (data.publicSettings) setPublicSettings(data.publicSettings);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setApiKey(window.localStorage.getItem(API_KEY_STORAGE) || "");
    refreshAuth();
  }, [refreshAuth]);

  const saveApiKey = (k: string) => {
    setApiKey(k);
    if (k) window.localStorage.setItem(API_KEY_STORAGE, k);
    else window.localStorage.removeItem(API_KEY_STORAGE);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    setUser(null);
    setAccess(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        access,
        publicSettings,
        loading,
        language,
        setLanguage,
        apiKey,
        saveApiKey,
        refreshAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
