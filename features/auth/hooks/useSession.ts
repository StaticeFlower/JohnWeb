"use client";

import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";

export function useSession(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useSession must be used within an AuthProvider");
  }
  return ctx;
}
