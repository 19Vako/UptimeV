import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function CreateInvoicePlaceholder() {
  const { jobId, teamId, timing } = useLocalSearchParams<{
    jobId?: string | string[];
    teamId?: string | string[];
    timing?: string | string[];
  }>();
  const validJobId = typeof jobId === 'string' ? jobId.trim() : '';
  const validTeamId = typeof teamId === 'string' ? teamId.trim() : '';
  const invoiceTiming = typeof timing === 'string' ? timing : undefined;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={8}
        >
          <Text style={styles.back}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Create invoice</Text>
        <View style={styles.placeholder} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>Invoice creation is coming soon</Text>
        <Text style={styles.message}>
          This placeholder does not create an invoice or change the job status.
        </Text>
        {validJobId && validTeamId ? (
          <Text style={styles.context}>
            Job: {validJobId}
            {'\n'}Team: {validTeamId}
            {invoiceTiming ? `\nInvoice: ${invoiceTiming}` : ''}
          </Text>
        ) : (
          <Text accessibilityRole="alert" style={styles.error}>
            A valid job ID and team ID are required.
          </Text>
        )}
      </View>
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
  headerTitle: { color: '#17211F', fontSize: 17, fontWeight: '700' },
  placeholder: { width: 30 },
  content: { flex: 1, justifyContent: 'center', gap: 12, padding: 24 },
  title: { color: '#17211F', fontSize: 22, fontWeight: '800', textAlign: 'center' },
  message: { color: '#667085', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  context: { marginTop: 10, color: '#818B94', fontSize: 13, lineHeight: 20, textAlign: 'center' },
  error: { marginTop: 10, color: '#B42318', fontSize: 14, textAlign: 'center' },
});
