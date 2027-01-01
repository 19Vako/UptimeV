import { Ionicons } from '@expo/vector-icons';
import { CallCustomerButton, SendSmsButton } from '@/features/contactCustomer';
import { JobTimerButton, useJobTimer } from '@/features/jobTimer';
import type { JobPost } from '@/shared/db';
import { router } from 'expo-router';
import React from 'react';
import { Alert, Linking, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  post: JobPost;
  onCompleteVisit: () => void;
};

function formatSchedule(start?: number, end?: number) {
  if (start == null) return 'Schedule not set';
  const startDate = new Date(start);
  const date = startDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const startTime = startDate.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  if (!end) return `${date}, ${startTime}`;
  const endTime = new Date(end).toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${date}, ${startTime} – ${endTime}`;
}

function formatVisitDay(timestamp?: number) {
  if (timestamp == null) return 'Job visit';
  const date = new Date(timestamp);
  const today = new Date();
  if (
    date.getFullYear() === today.getFullYear() &&
    date.getMonth() === today.getMonth() &&
    date.getDate() === today.getDate()
  ) {
    return 'Today';
  }
  return date.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}

export default function JobPostHeader({ post, onCompleteVisit }: Props) {
  const timer = useJobTimer(post.id);
  const canTrackTime = post.status === 'in_progress' || post.status === 'scheduled';

  const showMoreActions = () => {
    if (timer.elapsedSeconds === 0) {
      Alert.alert('Job actions', 'No additional actions are available yet.');
      return;
    }

    Alert.alert('Timer options', 'Reset the time tracked for this job?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reset timer',
        style: 'destructive',
        onPress: () => void timer.reset().catch(() => undefined),
      },
    ]);
  };

  const openAddress = () => {
    const destination =
      post.latitude != null && post.longitude != null
        ? `${post.latitude},${post.longitude}`
        : post.location.trim();
    if (!destination) {
      Alert.alert('Address unavailable', 'There is no location for this job.');
      return;
    }

    void Linking.openURL(`https://maps.google.com/?q=${encodeURIComponent(destination)}`).catch(
      (error: unknown) =>
        Alert.alert(
          'Unable to open map',
          error instanceof Error ? error.message : 'Please try again.',
        ),
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.back()}
          hitSlop={8}
          style={styles.back}
        >
          <Ionicons name="chevron-back" size={27} color="#17211F" />
        </Pressable>
        <View style={styles.contactActions}>
          <CallCustomerButton phone={post.customerPhone} />
          <SendSmsButton phone={post.customerPhone} />
        </View>
      </View>
      <View style={styles.visitDay}>
        <Ionicons name="car-outline" size={20} color="#8DBA19" />
        <View style={styles.statusMarker} />
        <Text style={styles.status}>{formatVisitDay(post.scheduledStartTime)}</Text>
      </View>
      <Text style={styles.title}>Visit for {post.customer || 'Customer not specified'}</Text>
      <Text style={styles.jobTitle}>{post.title || 'Untitled job'}</Text>
      <View style={styles.addressRow}>
        <Text style={styles.address}>{post.location || 'Address not provided'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open address in maps"
          disabled={!post.location.trim() && (post.latitude == null || post.longitude == null)}
          onPress={openAddress}
          style={({ pressed }) => [styles.mapButton, pressed && styles.pressed]}
        >
          <Ionicons name="navigate-outline" size={22} color="#8DBA19" />
        </Pressable>
      </View>
      <View style={styles.schedule}>
        <Text style={styles.scheduleLabel}>Schedule</Text>
        <Text style={styles.scheduleValue}>
          {formatSchedule(post.scheduledStartTime, post.scheduledEndTime)}
        </Text>
      </View>
      {canTrackTime ? (
        <View style={styles.actions}>
          <JobTimerButton timer={timer} />
          <Pressable
            accessibilityRole="button"
            onPress={onCompleteVisit}
            style={({ pressed }) => [styles.completeButton, pressed && styles.pressed]}
          >
            <Text style={styles.completeButtonText}>Complete Visit</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="More job actions"
            onPress={showMoreActions}
            style={({ pressed }) => [styles.moreButton, pressed && styles.pressed]}
          >
            <Text style={styles.moreButtonText}>•••</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 16,
    backgroundColor: '#FFFFFF',
    gap: 7,
  },
  topRow: {
    minHeight: 42,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  back: { width: 38, height: 38, alignItems: 'flex-start', justifyContent: 'center' },
  contactActions: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  visitDay: { flexDirection: 'row', alignItems: 'center', gap: 9, marginTop: 8 },
  statusMarker: { width: 11, height: 11, borderRadius: 2, backgroundColor: '#42A5D5' },
  status: { color: '#818B94', fontSize: 14 },
  title: { color: '#17211F', fontSize: 22, lineHeight: 28, fontWeight: '800' },
  jobTitle: { color: '#77818A', fontSize: 18, fontWeight: '700' },
  addressRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  address: { flex: 1, color: '#667085', fontSize: 15, lineHeight: 21 },
  mapButton: { width: 36, height: 42, alignItems: 'center', justifyContent: 'center' },
  schedule: { gap: 3, marginTop: 4 },
  scheduleLabel: { color: '#17211F', fontSize: 15, fontWeight: '700' },
  scheduleValue: { color: '#667085', fontSize: 15 },
  actions: { flexDirection: 'row', alignItems: 'stretch', gap: 6, marginTop: 12 },
  completeButton: {
    minHeight: 52,
    flex: 1.15,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 4,
    backgroundColor: '#8DBA0B',
  },
  completeButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  moreButton: {
    width: 48,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 4,
    backgroundColor: '#8DBA0B',
  },
  moreButtonText: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  pressed: { opacity: 0.8 },
});
