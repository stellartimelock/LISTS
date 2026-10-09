// Root back backgrounds the task. A long background or a phone lock ends the session.

import { usePathname, useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { AppState, BackHandler } from "react-native";

import { consumeLockedWhileAway, moveTaskToBack } from "@/src/native/session-keep";
import { noteBackground, noteForeground } from "@/src/auth/session-runtime";

export function SessionLifecycle() {
  const router = useRouter();
  const pathname = usePathname();
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (pathRef.current === "/settings") return false;
      void moveTaskToBack();
      return true;
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    const sub = AppState.addEventListener("change", (next) => {
      if (next === "background" || next === "inactive") {
        noteBackground(Date.now());
        return;
      }
      if (next !== "active") return;
      void (async () => {
        const locked = await consumeLockedWhileAway();
        const still = noteForeground(Date.now(), locked);
        if (!still && pathRef.current !== "/save-setup") {
          router.replace("/save-setup");
        }
      })();
    });
    return () => sub.remove();
  }, [router]);

  return null;
}
