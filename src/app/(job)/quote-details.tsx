import QuoteDetailsPage from '@/pages/quoteDetails';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function QuoteDetailsRoute() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const quoteId = typeof id === 'string' ? id.trim() : '';

  return <QuoteDetailsPage id={quoteId} />;
}
