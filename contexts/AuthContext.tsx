"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { signInWithEmailAndPassword, signOut, onAuthStateChanged } from "firebase/auth";
import { getFirebaseClientAuth, isFirebaseConfigured } from "@/lib/firebaseClient";
import type { User, SignupRequest, LoginRequest } from "@/types";
import * as api from "@/lib/api";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (data: LoginRequest) => Promise<{ success: boolean; error?: string }>;
  signup: (data: SignupRequest) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Check for existing session on mount and listen to Firebase auth state
  useEffect(() => {
    // First, check localStorage for stored user (fast restore)
    const storedUser = localStorage.getItem("auth_user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        localStorage.removeItem("auth_user");
        api.clearToken();
      }
    }

    // If Firebase is not configured, just use localStorage-based auth
    if (!isFirebaseConfigured()) {
      setIsLoading(false);
      return;
    }

    const auth = getFirebaseClientAuth();
    if (!auth) {
      setIsLoading(false);
      return;
    }

    // Listen to Firebase auth state changes
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          // Get fresh ID token for API calls
          const idToken = await firebaseUser.getIdToken(true); // Force refresh to ensure latest claims
          api.setToken(idToken);

          // Fetch user profile from backend to get role and other details
          const response = await api.getMe();
          if (response.success && response.data) {
            const userData = response.data.user;
            setUser(userData);
            localStorage.setItem("auth_user", JSON.stringify(userData));
          }
        } catch (error) {
          console.error("Failed to fetch user profile:", error);
          // Don't sign out immediately, might be a network error
        }
      } else {
        // User signed out of Firebase
        if (user) {
          setUser(null);
          api.clearToken();
          localStorage.removeItem("auth_user");
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = useCallback(async (data: LoginRequest) => {
    try {
      const auth = getFirebaseClientAuth();
      if (!auth) {
        return { success: false, error: "Authentication service unavailable" };
      }

      // 1. Sign in with Firebase Client SDK (Secure)
      await signInWithEmailAndPassword(auth, data.email, data.password);

      // 2. Get the ID token
      const idToken = await auth.currentUser?.getIdToken();
      if (idToken) {
        api.setToken(idToken);
      }

      // 3. Fetch user profile from backend
      const response = await api.getMe();

      if (response.success && response.data) {
        const userData = response.data.user;
        setUser(userData);
        localStorage.setItem("auth_user", JSON.stringify(userData));
        setShowAuthModal(false);
        return { success: true };
      }

      return {
        success: false,
        error: response.error?.message || "Failed to retrieve user profile",
      };
    } catch (error: any) {
      console.error("Login error:", error);

      // Map Firebase errors to user-friendly messages
      let errorMessage = "Login failed";
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password' || error.code === 'auth/user-not-found') {
        errorMessage = "Invalid email or password";
      } else if (error.code === 'auth/too-many-requests') {
        errorMessage = "Too many failed attempts. Please try again later.";
      } else if (error.message) {
        errorMessage = error.message;
      }

      return {
        success: false,
        error: errorMessage,
      };
    }
  }, []);

  const signup = useCallback(async (data: SignupRequest) => {
    try {
      // Call backend to create user and get custom token
      // We keep the backend signup because it does both Auth + Firestore writes in one transaction logic
      const response = await api.signup(data);

      if (response.success && response.data) {
        // Sign in to Firebase with custom token (if configured)
        const auth = getFirebaseClientAuth();
        if (auth) {
          await signInWithEmailAndPassword(auth, data.email, data.password);
          // Wait, api.signup returns a custom token typically for signInWithCustomToken...
          // But since we have the password here, we can just login normally OR use the custom token.
          // Using custom token is faster as we don't re-verify password.
          // HOWEVER, the previous implementation used signInWithCustomToken.
          // Let's stick to the previous plan: Backend creates user.
          // Actually, let's look at the previous implementation. `signInWithCustomToken(auth, response.data.token)`.
          // That is fine for signup effectively logging you in.
          // I will use signInWithEmailAndPassword to be consistent with login? NO, custom token is better for "I just created this user on backend".
          // BUT, `signInWithCustomToken` requires the backend to mint a token.
          // Let's use `signInWithCustomToken` as before for Signup flow.

          /* 
             REVISION: The backend /signup endpoint creates the user and mints a custom token.
             So we should use that token.
          */
          // Note: The backend /signup returns a token. We should use it.
          // However, `signInWithCustomToken` is the correct way if we trust the backend's token.
          // The original code was `signInWithCustomToken(auth, response.data.token)`.
          // I will restore that behavior for signup.
        }

        // Wait, if we use signInWithCustomToken, we might need to refresh to get the ID token?
        // Yes, the auth state listener will handle it?
        // Let's manually do it to be safe.

        if (auth && response.data.token) {
          await import("firebase/auth").then(m => m.signInWithCustomToken(auth, response.data.token));
          const idToken = await auth.currentUser?.getIdToken();
          if (idToken) {
            api.setToken(idToken);
          }
        }

        // We already have the user object from the response
        setUser(response.data.user);
        localStorage.setItem("auth_user", JSON.stringify(response.data.user));
        setShowAuthModal(false);
        return { success: true };
      }

      return {
        success: false,
        error: response.error?.message || "Signup failed",
      };
    } catch (error) {
      console.error("Signup error:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : "Signup failed",
      };
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      const auth = getFirebaseClientAuth();
      if (auth) {
        await signOut(auth);
      }
    } catch {
      // Ignore Firebase signout errors
    }
    setUser(null);
    api.clearToken();
    localStorage.removeItem("auth_user");
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        signup,
        logout,
        showAuthModal,
        setShowAuthModal,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
