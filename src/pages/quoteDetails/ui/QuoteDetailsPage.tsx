import { TableNames } from '@/shared/constants/table-names';
import { database, LineItem, Quote } from '@/shared/db';
import { QuoteHeaderWidget, QuoteSummaryWidget } from '@/widgets/quoteDetails';
import { Q } from '@nozbe/watermelondb';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

type Props = { id: string };

export function QuoteDetailsPage({ id }: Props) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setQuote(null);
    setLineItems([]);
    setError(null);
    setLoading(true);

    if (!id) {
      setError('A valid quote ID is required.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const loadQuote = async () => {
      try {
        const [record] = await database
          .get<Quote>(TableNames.QUOTES)
          .query(Q.where('id', id))
          .fetch();
        if (!record) {
          if (active) setLoading(false);
          return;
        }

        const relatedLineItems = await record.lineItems.fetch();
        if (!active) return;
        setQuote(record);
        setLineItems(relatedLineItems);
        setLoading(false);
      } catch (loadError: unknown) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load quote.');
        setLoading(false);
      }
    };

    void loadQuote();
    return () => {
      active = false;
    };
  }, [id]);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Text style={styles.back}>×</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Quote Details</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      {loading ? (
        <ActivityIndicator style={styles.center} color="#16805D" />
      ) : error ? (
        <Text style={styles.error}>{error}</Text>
      ) : !quote ? (
        <Text style={styles.error}>Quote not found.</Text>
      ) : (
        <ScrollView>
          <QuoteHeaderWidget
            quoteId={quote.id}
            title={quote.title}
            createdAt={quote.createdAt}
            status={quote.status}
          />
          <QuoteSummaryWidget
            discount={quote.discount}
            total={quote.total}
            discountPercent={quote.discountPercent}
            tax={quote.tax}
            requiredDeposit={quote.requiredDeposit}
            lineItems={lineItems}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F5' },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E4E7E9',
  },
  back: { width: 30, color: '#48545A', fontSize: 34, lineHeight: 36 },
  headerTitle: { color: '#17211F', fontWeight: '700', fontSize: 17 },
  headerPlaceholder: { width: 30 },
  center: { flex: 1, marginTop: 32 },
  error: { padding: 24, color: '#B42318', textAlign: 'center' },
});
