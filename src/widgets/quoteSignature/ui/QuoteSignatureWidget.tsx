import { formatMinorUnitAmount } from '@/entities/quote';
import { ClearSignatureButton } from '@/features/clearSignature';
import { ConfirmQuoteSignatureButton } from '@/features/confirmSignature';
import { getQuoteById } from '@/features/getQuotes';
import { TableNames } from '@/shared/constants/table-names';
import { database, Request, type Quote } from '@/shared/db';
import { SignaturePad, type SignaturePadHandle } from '@/shared/ui';
import { Q } from '@nozbe/watermelondb';
import { router } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Props = { quoteId: string };

export function QuoteSignatureWidget({ quoteId }: Props) {
  const signaturePad = useRef<SignaturePadHandle>(null);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoteCustomerId, setQuoteCustomerId] = useState<string>();
  const [hasSignature, setHasSignature] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(Boolean(quoteId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!quoteId) return;
    let active = true;

    const loadQuote = async () => {
      try {
        const quote = await getQuoteById(quoteId);
        let customerId = quote.customerId?.trim();
        if (!customerId && quote.requestId) {
          const [request] = await database
            .get<Request>(TableNames.REQUESTS)
            .query(Q.where('id', quote.requestId))
            .fetch();
          customerId = request?.customerId?.trim();
        }
        if (!active) return;
        setQuote(quote);
        setQuoteCustomerId(customerId || undefined);
        setLoading(false);
      } catch (loadError: unknown) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Quote not found.');
        setLoading(false);
      }
    };

    void loadQuote();

    return () => {
      active = false;
    };
  }, [quoteId]);

  if (!quoteId) {
    return (
      <SafeAreaView style={styles.stateContainer}>
        <Text style={styles.error}>A valid quote ID is required to capture a signature.</Text>
      </SafeAreaView>
    );
  }
  if (loading) {
    return (
      <SafeAreaView style={styles.stateContainer}>
        <ActivityIndicator style={styles.loading} color="#16805D" />
      </SafeAreaView>
    );
  }
  if (error || !quote) {
    return (
      <SafeAreaView style={styles.stateContainer}>
        <Text style={styles.error}>{error ?? 'Quote not found.'}</Text>
      </SafeAreaView>
    );
  }

  const clearSignature = () => {
    signaturePad.current?.clear();
    setHasSignature(false);
  };

  const readSignature = () => {
    if (!signaturePad.current) {
      return Promise.reject(new Error('Signature pad is not ready.'));
    }
    return signaturePad.current.read();
  };

  return (
    <View style={styles.container}>
      <View style={styles.actionsRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Skip signature"
          accessibilityState={{ disabled: saving }}
          disabled={saving}
          style={[styles.skipButton, saving && styles.disabledButton]}
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Text style={styles.skip}>Skip</Text>
        </Pressable>

        <View style={styles.Buttons}>
          <ClearSignatureButton onClear={clearSignature} disabled={!hasSignature || saving} />
          <ConfirmQuoteSignatureButton
            quoteId={quoteId}
            getSignature={readSignature}
            disabled={!hasSignature || saving}
            onConfirmed={() =>
              router.push({
                pathname: '/(job)/createJobPost',
                params: {
                  quoteId,
                  ...(quoteCustomerId ? { customerId: quoteCustomerId } : {}),
                },
              })
            }
            onBusyChange={setSaving}
          />
        </View>
      </View>
      <View style={styles.main}>
        <View style={styles.quoteHeader} pointerEvents="none">
          <Text numberOfLines={1} style={styles.quoteTitle}>
            {quote.title}
          </Text>
          <Text style={styles.quoteTotal}>${formatMinorUnitAmount(quote.total)}</Text>
        </View>
        <SignaturePad
          ref={signaturePad}
          onSignatureChange={setHasSignature}
          onError={(padError) =>
            Alert.alert('Signature pad error', padError.message || 'Could not read the signature.')
          }
        />
        {saving ? <View pointerEvents="auto" style={styles.savingOverlay} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  stateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F5',
  },
  container: { flex: 1, flexDirection: 'row' },
  actionsRow: {
    width: 60,
    justifyContent: 'space-between',
    paddingVertical: 100,
  },
  skipButton: {
    width: 74,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    transform: [{ rotate: '90deg' }],
  },
  skip: {
    color: '#48545A',
    fontSize: 20,
    fontWeight: '600',
  },
  Buttons: {
    flexDirection: 'row',
    width: 250,
    gap: 10,
    alignItems: 'center',
    alignSelf: 'center',
    transform: [{ rotate: '90deg' }],
  },
  disabledButton: { opacity: 0.5 },
  main: {
    flex: 1,
    minWidth: 0,
    position: 'relative',
    padding: 14,
  },
  quoteHeader: {
    position: 'absolute',
    top: 25,
    left: '100%',
    width: '100%',
    transformOrigin: 'top left',
    transform: [{ rotate: '90deg' }],
    zIndex: 1,
  },
  quoteTitle: { color: '#667085', fontSize: 16 },
  quoteTotal: { color: '#17211F', fontSize: 28, fontWeight: '800' },
  padContainer: {
    position: 'relative',
  },
  instructionOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  instruction: {
    color: '#737E87',
    fontSize: 16,
    textAlign: 'center',
  },
  savingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#FFFFFF22',
  },
  loading: { margin: 24 },
  error: { padding: 24, color: '#B42318', textAlign: 'center' },
});
