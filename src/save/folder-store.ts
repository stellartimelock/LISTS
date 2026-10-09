// App-private URI plus the Android persistedUriPermissions list.

import AsyncStorage from "@react-native-async-storage/async-storage";

import { getSessionKeep } from "@/src/native/session-keep";
import type { FolderPermissionStore } from "@/src/save/folder-permission";

export const FOLDER_KEY = "stl_save_folder_uri";

export function androidFolderStore(): FolderPermissionStore {
  return {
    async readStoredUri() {
      return AsyncStorage.getItem(FOLDER_KEY);
    },
    async writeStoredUri(uri: string) {
      await AsyncStorage.setItem(FOLDER_KEY, uri);
    },
    async clearStoredUri() {
      await AsyncStorage.removeItem(FOLDER_KEY);
    },
    async persistedUriPermissions() {
      const native = getSessionKeep();
      if (!native) throw new Error("unchecked");
      return native.persistedUriPermissions();
    },
    async takePersistableUriPermission(uri: string) {
      const native = getSessionKeep();
      if (!native) throw new Error("This phone cannot keep folder access.");
      const ok = await native.takePersistable(uri);
      if (!ok) throw new Error("Couldn't keep access to that folder.");
    },
  };
}
