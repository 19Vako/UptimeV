import JobPostPage from '@/pages/jobPost';
import { useLocalSearchParams } from 'expo-router';
import React from 'react';

export default function JobPost() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const validId = typeof id === 'string' ? id.trim() : Array.isArray(id) ? id[0]?.trim() : '';

  return <JobPostPage id={validId || ''} />;
}
