import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text } from 'react-native';

type Props = {
  phone?: string;
  label: string;
  action: (phone: string) => Promise<void>;
  compact?: boolean;
  iconName?: React.ComponentProps<typeof Ionicons>['name'];
};

export function CustomerContactButton({ phone, label, action, compact = false, iconName }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handlePress = async () => {
    if (!phone?.trim()) {
      const message = 'Customer phone is not provided';
      setError(message);
      if (compact) Alert.alert('Contact unavailable', message);
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await action(phone);
    } catch (actionError) {
      const message = actionError instanceof Error ? actionError.message : 'Unable to open app';
      setError(message);
      if (compact) Alert.alert('Unable to contact customer', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        disabled={(!compact && !phone?.trim()) || busy}
        onPress={() => void handlePress()}
        style={({ pressed }) => [
          compact ? styles.compactButton : styles.button,
          ((!phone?.trim() && !compact) || busy) && styles.disabled,
          pressed && styles.pressed,
        ]}
      >
        {busy ? <ActivityIndicator size="small" color="#176A51" /> : null}
        {!busy && compact && iconName ? (
          <Ionicons name={iconName} size={21} color="#17211F" />
        ) : null}
        {!compact ? <Text style={styles.label}>{label}</Text> : null}
      </Pressable>
      {!compact && error ? (
        <Text style={styles.error}>{error}</Text>
      ) : !compact && !phone?.trim() ? (
        <Text style={styles.error}>Add a customer phone to enable this action.</Text>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: '#E0F2EC',
  },
  compactButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
    backgroundColor: '#FFFFFF',
  },
  disabled: { opacity: 0.5 },
  pressed: { opacity: 0.75 },
  label: { color: '#176A51', fontWeight: '700', fontSize: 13 },
  error: { color: '#B42318', fontSize: 12, marginTop: 4 },
});
