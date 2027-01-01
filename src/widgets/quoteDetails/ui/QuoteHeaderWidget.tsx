import { Ionicons } from '@expo/vector-icons';
import { getQuoteById } from '@/features/getQuotes';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  quoteId: string;
  title: string;
  createdAt: Date;
  status: string;
};

const statusLabels: Record<string, string> = {
  draft: 'Draft',
  sent: 'Sent',
  approved: 'Approved',
  rejected: 'Rejected',
  changes_requested: 'Changes requested',
  expired: 'Expired',
};

type SignatureCheck = 'loading' | 'present' | 'absent' | 'error';

function formatCreatedAt(value: Date) {
  if (Number.isNaN(value.getTime())) return 'Date unavailable';
  return value.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function QuoteHeaderWidget({ quoteId, title, createdAt, status }: Props) {
  const [signatureCheck, setSignatureCheck] = useState<SignatureCheck>('loading');
  const signatureActionDisabled = signatureCheck !== 'absent';
  const statusLabel = statusLabels[status] ?? status;
  const sentLabel = status === 'draft' ? 'Not Yet' : 'Sent';

  useFocusEffect(
    useCallback(() => {
      let active = true;
      setSignatureCheck('loading');

      void getQuoteById(quoteId)
        .then((quote) => {
          if (!active) return;
          setSignatureCheck(quote.signatureUrl?.trim() ? 'present' : 'absent');
        })
        .catch((error: unknown) => {
          if (!active) return;
          setSignatureCheck('error');
          Alert.alert(
            'Unable to verify quote signature',
            error instanceof Error ? error.message : 'Could not load the quote signature.',
          );
        });

      return () => {
        active = false;
      };
    }, [quoteId]),
  );

  return (
    <View style={styles.container}>
      <View style={styles.statusRow}>
        <Ionicons name="document-text-outline" size={25} color="#B05A9A" />
        <View style={styles.statusIndicator} />
        <Text style={styles.statusLabel}>{statusLabel}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <View style={styles.dates}>
        <View style={styles.dateItem}>
          <Text style={styles.dateLabel}>Created</Text>
          <Text style={styles.dateValue}>{formatCreatedAt(createdAt)}</Text>
        </View>
        <View style={styles.dateItem}>
          <Text style={styles.dateLabel}>Sent</Text>
          <Text style={styles.dateValue}>{sentLabel}</Text>
        </View>
      </View>
      <View style={styles.actions}>
        <View style={styles.action}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Approve and Schedule"
            accessibilityState={{ disabled: signatureActionDisabled }}
            disabled={signatureActionDisabled}
            onPress={() => router.push({ pathname: '/(job)/signature', params: { quoteId } })}
            style={({ pressed }) => [
              styles.button,
              signatureActionDisabled && styles.disabledButton,
              pressed && !signatureActionDisabled && styles.pressed,
            ]}
          >
            <Ionicons name="hammer-outline" size={22} color="#FFFFFF" />
            <Text style={styles.buttonLabel}>Approve{'\n'}&amp; Schedule</Text>
          </Pressable>
        </View>
        <View style={styles.action}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Review and Send"
            accessibilityState={{ disabled: true }}
            disabled
            onPress={() => {}}
            style={styles.button}
          >
            <Ionicons name="paper-plane-outline" size={22} color="#FFFFFF" />
            <Text style={styles.buttonLabel}>Review & Send</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, backgroundColor: '#FFFFFF', gap: 12 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  statusIndicator: { width: 10, height: 10, borderRadius: 2, backgroundColor: '#697982' },
  statusLabel: { color: '#737E87', fontSize: 16 },
  title: { color: '#17211F', fontSize: 22, fontWeight: '800' },
  dates: { flexDirection: 'row', gap: 18 },
  dateItem: { flex: 1, gap: 3 },
  dateLabel: { color: '#34433D', fontSize: 20, fontWeight: '600' },
  dateValue: { color: '#737E87', fontSize: 15 },
  actions: { flexDirection: 'row', gap: 8 },
  action: { flex: 1, minWidth: 0 },
  button: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 8,
    borderRadius: 5,
    backgroundColor: '#16805D',
  },
  disabledButton: { opacity: 0.5 },
  buttonLabel: {
    color: '#FFFFFF',
    fontSize: 18,
    lineHeight: 18,
    fontWeight: '700',
  },
  pressed: { opacity: 0.8 },
});
