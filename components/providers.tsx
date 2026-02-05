"use client";

import type { ReactNode } from "react";
import { AuthProvider } from "@/contexts/AuthContext";
import { Navigation } from "@/components/navigation";
import { AuthModal } from "@/components/auth-modal";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <Navigation />
      <AuthModal />
      <main>{children}</main>
    </AuthProvider>
  );
}
