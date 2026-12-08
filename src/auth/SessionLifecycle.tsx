// Root back backgrounds the task instead of finishing it. Since 1.2.2 there is no
// background lock: Mega List stays signed in until the user signs out (Settings).

import { usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { BackHandler } from "react-native";

import { moveTaskToBack } from "@/src/native/session-keep";

export function SessionLifecycle() {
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

  return null;
}
