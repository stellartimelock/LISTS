import { configureStorage } from "@/src/utils/storage";

export const LISTS_SAVE = {
  rootFolder: "OS",
  appFolder: "Lists",
  type: "lists",
  fileName: "Lists.json",
  format: "stellar-lists",
} as const;

configureStorage({ ...LISTS_SAVE });
