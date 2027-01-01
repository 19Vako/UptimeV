import { formatMinorUnitAmount, parseMinorUnitAmount } from '@/entities/quote';
import { AcceptJobButton } from '@/features/acceptJob';
import { CancelJobProgressButton } from '@/features/cancelJobProgress';
import { getPostById } from '@/features/getPosts';
import { TableNames } from '@/shared/constants/table-names';
import { database, type Comment, type JobPost, type LineItem, type Quote } from '@/shared/db';
import JobPostHeader from '@/widgets/jobPostHeader';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import type { JobPostDetailsProps } from '../type';
import { ExpandableDetailItem } from './ExpandableDetailItem';

type DetailTab = 'visit' | 'details' | 'notes';

type LineItemRow = {
  id: string;
  name: string;
  description: string;
  quantity: number;
  unitPrice: number;
};

function formatSchedule(start?: number, end?: number) {
  if (start == null) return 'Schedule not set';
  const startDate = new Date(start);
  const date = startDate.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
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

export function JobPostDetails({ teamId, postId }: JobPostDetailsProps) {
  const [post, setPost] = useState<JobPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DetailTab>('visit');
  const [quoteLineItems, setQuoteLineItems] = useState<LineItem[]>([]);
  const [lineItemsLoading, setLineItemsLoading] = useState(false);
  const [lineItemsError, setLineItemsError] = useState<string | null>(null);
  const [mockLineItems, setMockLineItems] = useState<LineItemRow[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsError, setCommentsError] = useState<string | null>(null);
  const [completeVisitVisible, setCompleteVisitVisible] = useState(false);
  const [addLineItemVisible, setAddLineItemVisible] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemError, setNewItemError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    setPost(null);
    setLoading(true);
    setError(null);
    setActiveTab('visit');
    setMockLineItems([]);
    setCompleteVisitVisible(false);
    setAddLineItemVisible(false);
    if (!postId.trim()) {
      setError('A valid job ID is required.');
      setLoading(false);
      return () => {
        active = false;
      };
    }

    const loadPost = async () => {
      try {
        const record = await getPostById(postId);
        if (!active) return;
        const subscription = record.observe().subscribe({
          next: (updatedPost) => {
            if (!active) return;
            setPost(updatedPost);
            setLoading(false);
            setError(null);
          },
          error: (observationError: unknown) => {
            if (!active) return;
            setError(
              observationError instanceof Error
                ? observationError.message
                : 'Unable to observe this job.',
            );
            setLoading(false);
          },
        });
        unsubscribe = () => subscription.unsubscribe();
      } catch (loadError: unknown) {
        if (!active) return;
        setError(loadError instanceof Error ? loadError.message : 'Unable to load this job.');
        setLoading(false);
      }
    };

    void loadPost();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [postId]);

  useEffect(() => {
    let active = true;
    setQuoteLineItems([]);
    setLineItemsError(null);
    setLineItemsLoading(Boolean(post?.quoteId));

    if (!post?.quoteId)
      return () => {
        active = false;
      };

    const quoteId = post.quoteId;

    const loadLineItems = async () => {
      try {
        const quote = await database.get<Quote>(TableNames.QUOTES).find(quoteId);
        const items = await quote.lineItems.fetch();
        if (active) setQuoteLineItems(items);
      } catch (loadError: unknown) {
        if (!active) return;
        setLineItemsError(
          loadError instanceof Error ? loadError.message : 'Unable to load quote line items.',
        );
      } finally {
        if (active) setLineItemsLoading(false);
      }
    };

    void loadLineItems();
    return () => {
      active = false;
    };
  }, [post?.quoteId]);

  useEffect(() => {
    let active = true;
    setComments([]);
    setCommentsError(null);
    setCommentsLoading(Boolean(post));
    if (!post)
      return () => {
        active = false;
      };

    void post.comments
      .fetch()
      .then((loadedComments) => {
        if (active) setComments(loadedComments);
      })
      .catch((loadError: unknown) => {
        if (!active) return;
        setCommentsError(
          loadError instanceof Error ? loadError.message : 'Unable to load job notes.',
        );
      })
      .finally(() => {
        if (active) setCommentsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [post]);

  const displayLineItems = useMemo<LineItemRow[]>(
    () => [
      ...quoteLineItems.map((item) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
      ...mockLineItems,
    ],
    [mockLineItems, quoteLineItems],
  );
  const subtotal = displayLineItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const closeAddLineItemModal = () => {
    setAddLineItemVisible(false);
    setNewItemError(null);
  };

  const addMockLineItem = () => {
    const quantity = Number(newItemQuantity.trim());
    const price = newItemPrice.trim();
    if (!newItemName.trim()) {
      setNewItemError('Enter an item name.');
      return;
    }
    if (!Number.isSafeInteger(quantity) || quantity <= 0) {
      setNewItemError('Quantity must be a positive whole number.');
      return;
    }
    if (!/^\d+(?:\.\d{0,2})?$/.test(price)) {
      setNewItemError('Enter a valid price with up to two decimal places.');
      return;
    }
    const unitPrice = parseMinorUnitAmount(price);
    const lineTotal = unitPrice * quantity;
    const currentSubtotal = displayLineItems.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0,
    );
    if (
      !Number.isSafeInteger(unitPrice) ||
      !Number.isSafeInteger(lineTotal) ||
      !Number.isSafeInteger(currentSubtotal + lineTotal)
    ) {
      setNewItemError('The item price is too large.');
      return;
    }

    setMockLineItems((items) => [
      ...items,
      {
        id: `mock-${Date.now()}-${items.length}`,
        name: newItemName.trim(),
        description: newItemDescription.trim(),
        quantity,
        unitPrice,
      },
    ]);
    setNewItemName('');
    setNewItemDescription('');
    setNewItemQuantity('1');
    setNewItemPrice('');
    closeAddLineItemModal();
  };

  const goToInvoicePlaceholder = (timing: 'now' | 'later') => {
    if (!post) return;
    setCompleteVisitVisible(false);
    router.push({
      pathname: '/(job)/createInvoice',
      params: { jobId: post.id, teamId, timing },
    });
  };

  if (loading) return <ActivityIndicator style={styles.state} color="#8DBA19" />;
  if (error)
    return (
      <Text accessibilityRole="alert" style={styles.stateText}>
        {error}
      </Text>
    );
  if (!post) return <Text style={styles.stateText}>Job not found.</Text>;

  const isActiveVisit = post.status === 'in_progress' || post.status === 'scheduled';

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.container}>
        <JobPostHeader post={post} onCompleteVisit={() => setCompleteVisitVisible(true)} />
        {post.status === 'open' ? (
          <View style={styles.acceptContainer}>
            <AcceptJobButton
              postId={postId}
              teamId={teamId}
              onAccepted={() =>
                router.push({
                  pathname: '/(job)/(tabs)/myWorks',
                  params: { id: postId },
                })
              }
            />
          </View>
        ) : null}
        <View style={styles.tabs}>
          {(['visit', 'details', 'notes'] as const).map((tab) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: activeTab === tab }}
              key={tab}
              onPress={() => setActiveTab(tab)}
              style={[styles.tab, activeTab === tab && styles.activeTab]}
            >
              <Text style={[styles.tabText, activeTab === tab && styles.activeTabText]}>
                {tab === 'visit' ? 'Visit' : tab === 'details' ? 'Details' : 'Notes'}
              </Text>
            </Pressable>
          ))}
        </View>

        {activeTab === 'visit' ? (
          <View style={styles.tabContent}>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Instructions</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit instructions"
                onPress={() =>
                  Alert.alert('Instructions', 'Editing instructions is not available yet.')
                }
                style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              >
                <Ionicons name="add" size={27} color="#8DBA19" />
              </Pressable>
            </View>
            <ExpandableDetailItem
              label="Instructions"
              value={post.description || 'No instructions provided.'}
              collapsedLines={3}
              showLabel={false}
            />

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Line items</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Add line item"
                onPress={() => setAddLineItemVisible(true)}
                style={({ pressed }) => [styles.addButton, pressed && styles.pressed]}
              >
                <Ionicons name="add" size={27} color="#8DBA19" />
              </Pressable>
            </View>
            <View style={styles.lineItemsCard}>
              {lineItemsLoading ? (
                <ActivityIndicator color="#8DBA19" />
              ) : lineItemsError ? (
                <Text accessibilityRole="alert" style={styles.errorText}>
                  {lineItemsError}
                </Text>
              ) : displayLineItems.length === 0 ? (
                <Text style={styles.emptyText}>
                  {post.quoteId
                    ? 'No line items on the linked quote.'
                    : 'No quote is linked to this job.'}
                </Text>
              ) : (
                displayLineItems.map((item) => (
                  <View key={item.id} style={styles.lineItem}>
                    <Text style={styles.itemName}>{item.name}</Text>
                    {item.description ? (
                      <Text style={styles.itemDescription}>{item.description}</Text>
                    ) : null}
                    <View style={styles.itemPriceRow}>
                      <Text style={styles.itemPrice}>
                        {item.quantity} × ${formatMinorUnitAmount(item.unitPrice)}
                      </Text>
                      <Text style={styles.itemTotal}>
                        ${formatMinorUnitAmount(item.unitPrice * item.quantity)}
                      </Text>
                    </View>
                  </View>
                ))
              )}
              <View style={styles.subtotalRow}>
                <Text style={styles.subtotalLabel}>Subtotal</Text>
                <Text style={styles.subtotalValue}>${formatMinorUnitAmount(subtotal)}</Text>
              </View>
            </View>

            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Schedule</Text>
            </View>
            <ExpandableDetailItem
              label="Scheduled"
              value={formatSchedule(post.scheduledStartTime, post.scheduledEndTime)}
            />
          </View>
        ) : activeTab === 'details' ? (
          <View style={styles.tabContent}>
            <ExpandableDetailItem label="Customer" value={post.customer || 'Not specified'} />
            <ExpandableDetailItem label="Address" value={post.location || 'Not specified'} />
            {post.customerPhone ? (
              <ExpandableDetailItem label="Phone" value={post.customerPhone} />
            ) : null}
            <ExpandableDetailItem
              label="Task type"
              value={post.taskType ? post.taskType.replace(/_/g, ' ') : 'Not specified'}
            />
            <ExpandableDetailItem label="Status" value={post.status.replace(/_/g, ' ')} />
            <ExpandableDetailItem label="Created" value={post.createdAt.toLocaleString()} />
            <ExpandableDetailItem label="Updated" value={post.updatedAt.toLocaleString()} />
            {isActiveVisit ? (
              <View style={styles.workActions}>
                <Pressable
                  accessibilityRole="button"
                  style={styles.reportButton}
                  onPress={() =>
                    router.push({
                      pathname: '/(job)/createReport',
                      params: { id: postId, teamId },
                    })
                  }
                >
                  <Text style={styles.reportButtonText}>Create completion report</Text>
                </Pressable>
                {post.status === 'in_progress' ? (
                  <CancelJobProgressButton jobId={postId} teamId={teamId} />
                ) : null}
              </View>
            ) : null}
          </View>
        ) : (
          <View style={styles.notesContent}>
            <Text style={styles.sectionTitle}>Notes</Text>
            {commentsLoading ? (
              <ActivityIndicator color="#8DBA19" />
            ) : commentsError ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {commentsError}
              </Text>
            ) : comments.length === 0 ? (
              <Text style={styles.emptyText}>No notes have been added to this job.</Text>
            ) : (
              comments.map((comment) => (
                <View key={comment.id} style={styles.comment}>
                  <Text style={styles.commentText}>{comment.comment}</Text>
                  <Text style={styles.commentDate}>{comment.createdAt.toLocaleString()}</Text>
                </View>
              ))
            )}
          </View>
        )}
      </ScrollView>

      <Modal
        transparent
        visible={completeVisitVisible}
        animationType="slide"
        onRequestClose={() => setCompleteVisitVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.actionSheet}>
            <Text style={styles.modalTitle}>Complete final visit and...</Text>
            <Pressable style={styles.sheetOption} onPress={() => goToInvoicePlaceholder('now')}>
              <Ionicons name="document-text-outline" size={23} color="#8C78C6" />
              <Text style={styles.sheetOptionText}>Close job & invoice now</Text>
            </Pressable>
            <Pressable style={styles.sheetOption} onPress={() => goToInvoicePlaceholder('later')}>
              <Ionicons name="document-attach-outline" size={23} color="#8C78C6" />
              <Text style={styles.sheetOptionText}>Close job & invoice later</Text>
            </Pressable>
            <Pressable style={styles.sheetOption} onPress={() => setCompleteVisitVisible(false)}>
              <Ionicons name="construct-outline" size={23} color="#8DBA19" />
              <Text style={styles.sheetOptionText}>Leave job open</Text>
            </Pressable>
            <View style={styles.sheetDivider} />
            <Pressable style={styles.sheetOption} onPress={() => setCompleteVisitVisible(false)}>
              <Ionicons name="close-outline" size={25} color="#818B94" />
              <Text style={styles.sheetOptionText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal
        transparent
        visible={addLineItemVisible}
        animationType="slide"
        onRequestClose={closeAddLineItemModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.actionSheet}>
            <Text style={styles.modalTitle}>Add line item</Text>
            <TextInput
              accessibilityLabel="Item name"
              value={newItemName}
              onChangeText={setNewItemName}
              placeholder="Name"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Item description"
              value={newItemDescription}
              onChangeText={setNewItemDescription}
              placeholder="Description (optional)"
              style={styles.modalInput}
            />
            <View style={styles.modalInputRow}>
              <TextInput
                accessibilityLabel="Quantity"
                value={newItemQuantity}
                onChangeText={setNewItemQuantity}
                placeholder="Quantity"
                keyboardType="number-pad"
                style={[styles.modalInput, styles.halfInput]}
              />
              <TextInput
                accessibilityLabel="Unit price"
                value={newItemPrice}
                onChangeText={setNewItemPrice}
                placeholder="Unit price"
                keyboardType="decimal-pad"
                style={[styles.modalInput, styles.halfInput]}
              />
            </View>
            {newItemError ? (
              <Text accessibilityRole="alert" style={styles.errorText}>
                {newItemError}
              </Text>
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={addMockLineItem}
              style={({ pressed }) => [styles.saveItemButton, pressed && styles.pressed]}
            >
              <Text style={styles.saveItemButtonText}>Add item</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={closeAddLineItemModal}
              style={styles.cancelModalButton}
            >
              <Text style={styles.cancelModalText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F3F4F5' },
  container: { flexGrow: 1, paddingBottom: 24 },
  state: { flex: 1, marginTop: 32 },
  stateText: { padding: 24, color: '#667085', textAlign: 'center' },
  acceptContainer: { paddingHorizontal: 18, backgroundColor: '#FFFFFF' },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E4E7E9',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 15,
    borderBottomWidth: 4,
    borderBottomColor: 'transparent',
  },
  activeTab: { borderBottomColor: '#8DBA19' },
  tabText: { color: '#818B94', fontSize: 15, fontWeight: '600' },
  activeTabText: { color: '#17211F', fontWeight: '700' },
  tabContent: { gap: 0 },
  sectionHeading: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    marginTop: 8,
    backgroundColor: '#FFFFFF',
  },
  sectionTitle: { color: '#17211F', fontSize: 16, fontWeight: '700' },
  addButton: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' },
  lineItemsCard: { paddingHorizontal: 18, paddingVertical: 8, backgroundColor: '#FFFFFF' },
  lineItem: { gap: 5, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ECEEEF' },
  itemName: { color: '#34433D', fontSize: 16 },
  itemDescription: { color: '#77818A', fontSize: 14 },
  itemPriceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  itemPrice: { color: '#667085', fontSize: 15 },
  itemTotal: { color: '#667085', fontSize: 15 },
  subtotalRow: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#E4E7E9',
  },
  subtotalLabel: { color: '#34433D', fontSize: 16 },
  subtotalValue: { color: '#34433D', fontSize: 16, fontWeight: '700' },
  emptyText: { paddingVertical: 14, color: '#77818A', fontSize: 14, lineHeight: 20 },
  errorText: { paddingVertical: 12, color: '#B42318', fontSize: 13, lineHeight: 18 },
  workActions: { gap: 12, padding: 18 },
  reportButton: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: '#8DBA19',
  },
  reportButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
  notesContent: { gap: 12, padding: 18, backgroundColor: '#FFFFFF' },
  comment: { gap: 5, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ECEEEF' },
  commentText: { color: '#34433D', fontSize: 15, lineHeight: 21 },
  commentDate: { color: '#818B94', fontSize: 12 },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: '#00000066' },
  actionSheet: {
    maxHeight: '85%',
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 28,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    backgroundColor: '#FFFFFF',
    gap: 8,
  },
  modalTitle: { marginBottom: 10, color: '#17211F', fontSize: 20, fontWeight: '800' },
  sheetOption: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 14 },
  sheetOptionText: { color: '#667085', fontSize: 15, fontWeight: '600' },
  sheetDivider: { height: 1, marginVertical: 6, backgroundColor: '#E4E7E9' },
  modalInput: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#D5DED9',
    borderRadius: 8,
    color: '#17211F',
    fontSize: 15,
  },
  modalInputRow: { flexDirection: 'row', gap: 10 },
  halfInput: { flex: 1 },
  saveItemButton: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
    borderRadius: 5,
    backgroundColor: '#8DBA19',
  },
  saveItemButtonText: { color: '#FFFFFF', fontWeight: '800' },
  cancelModalButton: { minHeight: 42, alignItems: 'center', justifyContent: 'center' },
  cancelModalText: { color: '#667085', fontWeight: '700' },
  pressed: { opacity: 0.8 },
});
