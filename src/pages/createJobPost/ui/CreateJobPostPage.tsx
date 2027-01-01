import CreateJobPostWidget from '@/widgets/createJobPost';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  quoteId?: string;
  customerId?: string;
};

export const CreateJobPostPage = ({ quoteId, customerId }: Props) => {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => router.navigate('/(job)/(tabs)/home')}
          hitSlop={8}
        >
          <Text style={styles.back}>×</Text>
        </Pressable>
        <Text style={styles.headerTitle}>New Job</Text>
        <View style={styles.headerPlaceholder} />
      </View>
      <CreateJobPostWidget quoteId={quoteId} customerId={customerId} />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f7fb',
  },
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
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 44,
    marginTop: 12,
    marginLeft: 16,
    borderRadius: 22,
    backgroundColor: '#ffffff',
    shadowColor: '#172033',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 3,
  },
  backIcon: {
    color: '#172033',
    fontSize: 28,
  },
});
