import { useAuth } from '@/features/auth';
import JobPostDetails from '@/widgets/jobPostDetails';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

export const JobPostPage = ({ id }: { id: string }) => {
  const { team, teamStatus, teamError, refreshTeamStatus, loading } = useAuth();

  if (!id) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>A valid job ID is required.</Text>
      </View>
    );
  }

  if (loading || teamStatus === 'checking') {
    return <ActivityIndicator style={styles.state} color="#16805D" />;
  }

  if (teamStatus === 'error') {
    return (
      <View style={styles.state}>
        <Text accessibilityRole="alert" style={styles.stateText}>
          {teamError ?? 'Unable to load your team.'}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => void refreshTeamStatus()}
          style={({ pressed }) => [styles.retryButton, pressed && styles.pressed]}
        >
          <Text style={styles.retryText}>Retry</Text>
        </Pressable>
      </View>
    );
  }

  if (teamStatus !== 'ready' || !team) {
    return (
      <View style={styles.state}>
        <Text style={styles.stateText}>Set up a team before managing jobs.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <JobPostDetails teamId={team.id} postId={id} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
  state: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    padding: 24,
    backgroundColor: '#f5f7fb',
  },
  stateText: { color: '#667085', fontSize: 15, lineHeight: 22, textAlign: 'center' },
  retryButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#16805D',
  },
  retryText: { color: '#FFFFFF', fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
