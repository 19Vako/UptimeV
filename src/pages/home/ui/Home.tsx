import { useAuth } from '@/features/auth';
import { clearDemoData, seedDemoJobs } from '@/shared/db/seedDemoJobs';
import { CreateEntityMenu } from '@/widgets/createEntityMenu';
import { HomeWorkflowWidget } from '@/widgets/homeWorkflow';
import React, { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

export const Home = () => {
  const [seeding, setSeeding] = useState(false);
  const [clearing, setClearing] = useState(false);
  const { user, teamStatus } = useAuth();
  const userId = user?.id;

  const addDemoJobs = async () => {
    if (!__DEV__ || seeding || clearing || !userId || teamStatus !== 'ready') return;
    setSeeding(true);
    try {
      const count = await seedDemoJobs(userId);
      Alert.alert(
        count > 0 ? 'Demo data added' : 'Demo data already exists',
        count > 0
          ? `${count} demo records were prepared for the current user.`
          : 'The demo records are already in your local database.',
      );
    } catch (error) {
      Alert.alert(
        'Could not add demo jobs',
        error instanceof Error ? error.message : 'An unexpected database error occurred.',
      );
    } finally {
      setSeeding(false);
    }
  };

  const removeDemoData = async () => {
    if (!__DEV__ || clearing || seeding) return;
    setClearing(true);
    try {
      const count = await clearDemoData(userId);
      Alert.alert(
        count > 0 ? 'Demo data removed' : 'Nothing to remove',
        count > 0
          ? `${count} demo records were removed for this local session.`
          : 'No demo records were found.',
      );
    } catch (error) {
      Alert.alert(
        'Could not remove demo data',
        error instanceof Error ? error.message : 'An unexpected database error occurred.',
      );
    } finally {
      setClearing(false);
    }
  };

  return (
    <View style={styles.container}>
      <HomeWorkflowWidget />
      <CreateEntityMenu />
      {__DEV__ ? (
        <View style={styles.demoPanel}>
          <View style={styles.demoText}>
            <Text style={styles.demoTitle}>Demo database</Text>
            <Text style={styles.demoDescription}>
              Add fictional customers, jobs, requests, quotes, reports, and invoices.
            </Text>
          </View>
          <Pressable
            disabled={seeding || clearing || !userId || teamStatus !== 'ready'}
            onPress={() => void addDemoJobs()}
            style={({ pressed }) => [
              styles.demoButton,
              (pressed || seeding || clearing || !userId || teamStatus !== 'ready') &&
                styles.pressed,
            ]}
          >
            <Text style={styles.demoButtonText}>
              {seeding
                ? 'Adding...'
                : teamStatus !== 'ready'
                  ? 'Waiting for team'
                  : 'Add demo data'}
            </Text>
          </Pressable>
          <Pressable
            disabled={clearing || seeding}
            onPress={() => void removeDemoData()}
            style={({ pressed }) => [
              styles.demoButton,
              styles.dangerButton,
              (pressed || clearing || seeding) && styles.pressed,
            ]}
          >
            <Text style={styles.demoButtonText}>
              {clearing ? 'Removing...' : 'Remove demo data'}
            </Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  demoPanel: {
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 4,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#E9F0ED',
    gap: 10,
  },
  demoText: { gap: 3 },
  demoTitle: { color: '#17211F', fontWeight: '800', fontSize: 14 },
  demoDescription: { color: '#667085', fontSize: 12 },
  demoButton: {
    minHeight: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    backgroundColor: '#16805D',
  },
  dangerButton: {
    backgroundColor: '#B42318',
  },
  demoButtonText: { color: '#FFFFFF', fontWeight: '800' },
  pressed: { opacity: 0.8 },
});
