import { PostStatus } from '@/entities/jobPost';
import { useAuth } from '@/features/auth';
import { getJobs } from '@/features/getJobs';
import { JobPost } from '@/shared/db';
import { JobPostListItem } from '@/widgets/jobPostList/ui/JobPostListItem';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

type WorkTab = 'inProgress' | 'completed' | 'all';

export const MyWorksPage = () => {
  const { team, teamStatus, teamError } = useAuth();
  const [activeTab, setActiveTab] = useState<WorkTab>('inProgress');
  const [posts, setPosts] = useState<JobPost[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const teamId = team?.id.trim();

    if (teamStatus === 'checking') {
      setLoading(true);
      setError(null);
      setPosts([]);
    } else if (teamStatus === 'error') {
      setLoading(false);
      setPosts([]);
      setError(teamError ?? 'Unable to load team.');
    } else if (!teamId) {
      setLoading(false);
      setPosts([]);
      setError(
        teamStatus === 'required'
          ? 'No team is associated with this account.'
          : 'Unable to identify the current team.',
      );
    } else {
      setLoading(true);
      setError(null);
      setPosts([]);
      getJobs(teamId)
        .then((jobs) => {
          if (active) setPosts(jobs);
        })
        .catch((loadError: unknown) => {
          if (active) {
            setError(loadError instanceof Error ? loadError.message : 'Unable to load jobs.');
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }

    return () => {
      active = false;
    };
  }, [team?.id, teamError, teamStatus]);

  const teamPosts = useMemo(
    () => posts.filter((post) => post.assignedTeamId === team?.id),
    [posts, team?.id],
  );
  const filteredPosts = useMemo(() => {
    if (activeTab === 'inProgress') {
      return teamPosts.filter(
        (post) => post.status === PostStatus.SCHEDULED || post.status === PostStatus.INPROGRESS,
      );
    }

    if (activeTab === 'completed') {
      return teamPosts.filter((post) => post.status === PostStatus.COMPLETED);
    }

    const query = search.trim().toLocaleLowerCase();
    return teamPosts.filter(
      (post) =>
        !query ||
        post.title.toLocaleLowerCase().includes(query) ||
        post.customer.toLocaleLowerCase().includes(query),
    );
  }, [activeTab, search, teamPosts]);

  const tabs: { key: WorkTab; label: string }[] = [
    { key: 'inProgress', label: 'In progress' },
    { key: 'completed', label: 'Completed' },
    { key: 'all', label: 'All jobs' },
  ];

  if (loading || teamStatus === 'checking') return <ActivityIndicator style={styles.state} />;
  if (error) return <Text style={styles.stateMessage}>{error}</Text>;

  return (
    <View style={styles.container}>
      <View style={styles.tabsContainer}>
        {tabs.map((tab) => (
          <Pressable
            key={tab.key}
            accessibilityRole="button"
            onPress={() => setActiveTab(tab.key)}
            style={[styles.tab, activeTab === tab.key && styles.activeTab]}
          >
            <Text style={[styles.tabText, activeTab === tab.key && styles.activeTabText]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {activeTab === 'all' ? (
        <TextInput
          accessibilityLabel="Search jobs"
          value={search}
          onChangeText={setSearch}
          placeholder="Search by job or customer"
          placeholderTextColor="#98A2B3"
          style={styles.search}
        />
      ) : null}

      <ScrollView contentContainerStyle={styles.list}>
        {filteredPosts.map((post) => (
          <View key={post.id}>
            <JobPostListItem jobPost={post} />
          </View>
        ))}
        {filteredPosts.length === 0 ? (
          <Text style={styles.stateMessage}>
            {activeTab === 'all' && search.trim()
              ? 'No matching jobs found.'
              : activeTab === 'completed'
                ? 'No completed jobs yet.'
                : activeTab === 'all'
                  ? 'No jobs found.'
                  : 'No jobs in progress.'}
          </Text>
        ) : null}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  tabsContainer: {
    flexDirection: 'row',
    marginHorizontal: 12,
    marginTop: 12,
    marginBottom: 8,
    padding: 4,
    backgroundColor: '#E5E7EB',
    borderRadius: 12,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
  },
  activeTab: { backgroundColor: '#fff' },
  tabText: { color: '#667085', fontSize: 12, fontWeight: '500' },
  activeTabText: { color: '#17211F', fontWeight: '700' },
  search: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#D0D5DD',
    backgroundColor: '#fff',
    color: '#17211F',
  },
  list: { paddingHorizontal: 12, paddingBottom: 24, flexGrow: 1 },
  createButton: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 46,
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: '#16805D',
  },
  createButtonText: { color: '#fff', fontWeight: '800' },
  state: { flex: 1, marginTop: 32 },
  stateMessage: { flex: 1, padding: 24, textAlign: 'center', color: '#667085' },
});

export default MyWorksPage;
