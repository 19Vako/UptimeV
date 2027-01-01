import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { JobTimerState } from '../model/useJobTimer';

const formatDuration = (seconds: number) => {
  const totalSeconds = Math.floor(seconds);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remainingSeconds = totalSeconds % 60;
  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, '0'))
    .join(':');
};

export function JobTimerButton({ timer }: { timer: JobTimerState }) {
  const { elapsedSeconds, isRunning, loading, busy, error, start, pause } = timer;

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isRunning ? 'Pause timer' : 'Start timer'}
        accessibilityState={{ disabled: loading || busy }}
        disabled={loading || busy}
        onPress={() => void (isRunning ? pause() : start()).catch(() => undefined)}
        style={({ pressed }) => [
          styles.button,
          isRunning && styles.runningButton,
          pressed && styles.pressed,
        ]}
      >
        {loading || busy ? (
          <Text style={[styles.buttonText, isRunning && styles.runningText]}>
            {loading ? 'Loading…' : 'Saving…'}
          </Text>
        ) : (
          <View style={styles.buttonContent}>
            <Ionicons
              name={isRunning ? 'stopwatch-outline' : 'play-circle-outline'}
              size={20}
              color={isRunning ? '#718F12' : '#FFFFFF'}
            />
            <Text style={[styles.buttonText, isRunning && styles.runningText]}>
              {isRunning ? formatDuration(elapsedSeconds) : 'Start Timer'}
            </Text>
          </View>
        )}
      </Pressable>
      {error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, gap: 6 },
  button: {
    minHeight: 50,
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 10,
    borderRadius: 5,
    backgroundColor: '#8DBA19',
  },
  runningButton: { borderWidth: 1, borderColor: '#8DBA19', backgroundColor: '#FFFFFF' },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  buttonContent: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7 },
  runningText: { color: '#718F12', fontVariant: ['tabular-nums'] },
  pressed: { opacity: 0.8 },
  error: { color: '#B42318', fontSize: 11 },
});
