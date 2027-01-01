import CreateJobPostPage from '@/pages/createJobPost';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function CreateJobPost() {
  const { quoteId, customerId } = useLocalSearchParams<{
    quoteId?: string | string[];
    customerId?: string | string[];
  }>();
  const validQuoteId = typeof quoteId === 'string' ? quoteId.trim() : undefined;
  const validCustomerId = typeof customerId === 'string' ? customerId.trim() : undefined;

  return <CreateJobPostPage quoteId={validQuoteId} customerId={validCustomerId} />;
}
