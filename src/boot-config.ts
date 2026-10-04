import { LISTS_SAVE } from "@/src/lists/save-config";
import { configureStorage } from "@/src/utils/storage";

configureStorage({ ...LISTS_SAVE });
