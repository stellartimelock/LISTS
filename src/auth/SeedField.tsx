// Stable seed field so Fortress can fill it, including a second time after clear.

import { useRef } from "react";
import { findNodeHandle, TextInput, type TextInputProps } from "react-native";

import {
  SEED_AUTOFILL_IMPORTANCE,
  SEED_FIELD_NATIVE_ID,
  autofillRequestAfterEdit,
} from "@/src/auth/seed-autofill";
import { bindSeedField, refillSeedField } from "@/src/native/session-keep";

type Props = Omit<TextInputProps, "onChangeText" | "value"> & {
  value: string;
  onChangeText: (text: string) => void;
};

export function SeedField({ value, onChangeText, ...rest }: Props) {
  const inputRef = useRef<TextInput>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const bind = () => {
    const tag = findNodeHandle(inputRef.current);
    if (tag != null) void bindSeedField(tag);
  };

  return (
    <TextInput
      {...rest}
      ref={inputRef}
      value={value}
      nativeID={SEED_FIELD_NATIVE_ID}
      importantForAutofill={SEED_AUTOFILL_IMPORTANCE}
      autoComplete="password"
      autoCorrect={false}
      autoCapitalize="characters"
      spellCheck={false}
      secureTextEntry={false}
      collapsable={false}
      onLayout={bind}
      onChangeText={(text) => {
        const previous = valueRef.current;
        valueRef.current = text;
        onChangeText(text);
        if (autofillRequestAfterEdit(previous, text) === "refill") {
          const tag = findNodeHandle(inputRef.current);
          if (tag != null) void refillSeedField(tag);
        }
      }}
    />
  );
}
