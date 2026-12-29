"use client";
import { createContext, useContext } from "react";
import type { Profile } from "./useProfile";

type Ctx = { profile: Profile; reload: () => void };
const ProfileCtx = createContext<Ctx | null>(null);
export const ProfileProvider = ProfileCtx.Provider;

function useCtx(): Ctx {
  const ctx = useContext(ProfileCtx);
  if (!ctx) throw new Error("Profile hooks must be used inside AppGate");
  return ctx;
}
export const useCurrentProfile = () => useCtx().profile;
/** Call after changing the profile so the menu and greetings update. */
export const useReloadProfile = () => useCtx().reload;
