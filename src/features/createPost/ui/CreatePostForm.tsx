import { TASK_TYPE_LABELS, type TaskType } from '@/entities/jobPost';
import { formatMinorUnitAmount } from '@/entities/quote';
import type { LineItem } from '@/shared/db';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { createJobPost } from '../model/createJobPost';
import { CreatePostFormValues, createPostSchema } from '../types';
import FormInput from './FormInput';

type ScheduleField = 'start' | 'end';

type Props = {
  customerId?: string;
  customer?: string;
  location?: string;
  customerPhone?: string;
  latitude?: number;
  longitude?: number;
  quoteId?: string;
  initialTitle?: string;
  isQuoteFlow?: boolean;
  lineItems?: LineItem[];
  lineItemsLoading?: boolean;
  lineItemsError?: string | null;
  onClientPress?: () => void;
};

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const TIME_PATTERN = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

function toLocalDateTime(date: Date, time: string) {
  if (!TIME_PATTERN.test(time)) return '';
  const [hours, minutes] = time.split(':').map(Number);
  const value = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hours, minutes);
  return value.toISOString();
}

function formatTime(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

function formatDate(value?: string) {
  if (!value) return 'Select date';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Select date';
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

const CreatePostForm = ({
  customerId,
  customer,
  location,
  customerPhone,
  latitude,
  longitude,
  quoteId,
  initialTitle,
  isQuoteFlow = false,
  lineItems = [],
  lineItemsLoading = false,
  lineItemsError,
  onClientPress,
}: Props) => {
  const [notification, setNotification] = useState({
    visible: false,
    title: '',
    message: '',
  });
  const [calendarMonth, setCalendarMonth] = useState(() => new Date());
  const [activeScheduleField, setActiveScheduleField] = useState<ScheduleField>('start');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');

  const defaultValues = useMemo<CreatePostFormValues>(
    () => ({
      title: initialTitle ?? '',
      description: '',
      customerId: customerId ?? (isQuoteFlow ? '' : '0000'),
      customer: customer ?? '',
      location: location ?? '',
      taskType: 'job_visit',
      customerPhone: customerPhone ?? '',
      scheduledStartTime: '',
      scheduledEndTime: '',
      latitude,
      longitude,
    }),
    [customerId, customer, location, customerPhone, latitude, longitude, initialTitle, isQuoteFlow],
  );

  const {
    control,
    handleSubmit,
    reset,
    setError,
    clearErrors,
    setValue,
    trigger,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CreatePostFormValues>({
    resolver: zodResolver(createPostSchema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
    setStartTime(formatTime(defaultValues.scheduledStartTime));
    setEndTime(formatTime(defaultValues.scheduledEndTime));
  }, [defaultValues, reset]);

  const scheduledStartTime = watch('scheduledStartTime');
  const scheduledEndTime = watch('scheduledEndTime');
  const activeDateTime = activeScheduleField === 'start' ? scheduledStartTime : scheduledEndTime;
  const activeDate = activeDateTime ? new Date(activeDateTime) : undefined;
  const monthLabel = calendarMonth.toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
  const calendarDays = useMemo(() => {
    const firstDay = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
    firstDay.setDate(firstDay.getDate() - firstDay.getDay());
    return Array.from(
      { length: 42 },
      (_, index) =>
        new Date(firstDay.getFullYear(), firstDay.getMonth(), firstDay.getDate() + index),
    );
  }, [calendarMonth]);
  const subtotal = lineItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const showNotification = (title: string, message: string) => {
    setNotification({ visible: true, title, message });
  };

  const updateScheduleTime = (field: ScheduleField, time: string) => {
    const fieldName = field === 'start' ? 'scheduledStartTime' : 'scheduledEndTime';
    const currentValue = field === 'start' ? scheduledStartTime : scheduledEndTime;
    const currentDate = currentValue ? new Date(currentValue) : undefined;

    if (!time) {
      setValue(fieldName, '', { shouldValidate: true, shouldDirty: true });
      clearErrors(fieldName);
      return;
    }

    if (!TIME_PATTERN.test(time)) {
      setError(fieldName, { type: 'manual', message: 'Enter time in HH:MM format.' });
      return;
    }

    if (!currentDate || Number.isNaN(currentDate.getTime())) {
      setError(fieldName, { type: 'manual', message: 'Select a date first.' });
      return;
    }

    clearErrors(fieldName);
    setValue(fieldName, toLocalDateTime(currentDate, time), {
      shouldValidate: true,
      shouldDirty: true,
    });
    void trigger(['scheduledStartTime', 'scheduledEndTime']);
  };

  const selectCalendarDate = (date: Date) => {
    const fieldName = activeScheduleField === 'start' ? 'scheduledStartTime' : 'scheduledEndTime';
    const currentValue = activeScheduleField === 'start' ? scheduledStartTime : scheduledEndTime;
    const timeValue =
      activeScheduleField === 'start'
        ? TIME_PATTERN.test(startTime)
          ? startTime
          : '09:00'
        : TIME_PATTERN.test(endTime)
          ? endTime
          : '10:00';
    const value = toLocalDateTime(date, timeValue);

    if (activeScheduleField === 'start') setStartTime(timeValue);
    else setEndTime(timeValue);

    setValue(fieldName, value, { shouldValidate: true, shouldDirty: true });
    clearErrors(fieldName);

    if (currentValue) void trigger(['scheduledStartTime', 'scheduledEndTime']);
  };

  const onSubmit = async (data: CreatePostFormValues) => {
    try {
      await createJobPost({
        ...data,
        quoteId,
        customerPhone: data.customerPhone || undefined,
        scheduledStartTime: data.scheduledStartTime
          ? Date.parse(data.scheduledStartTime)
          : undefined,
        scheduledEndTime: data.scheduledEndTime ? Date.parse(data.scheduledEndTime) : undefined,
      });
      showNotification('Success', 'Post created successfully');
      router.navigate('/(job)/(tabs)/home');
      reset(defaultValues);
      setStartTime('');
      setEndTime('');
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create post';
      showNotification('Error', errorMessage);
      console.error('Create post error:', error);
    }
  };

  const handleClientPress = () => {
    if (onClientPress) {
      onClientPress();
      return;
    }
    Alert.alert('Client details', 'The client profile screen is not available yet.');
  };

  const selectDateField = (field: ScheduleField) => {
    setActiveScheduleField(field);
    const value = field === 'start' ? scheduledStartTime : scheduledEndTime;
    if (value) {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        setCalendarMonth(new Date(date.getFullYear(), date.getMonth(), 1));
      }
    }
  };

  return (
    <>
      <View style={styles.form}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.sectionHeading}>
            <Text style={styles.sectionHeadingText}>Service for</Text>
          </View>
          <View style={styles.clientCard}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open client details"
              onPress={handleClientPress}
              style={({ pressed }) => [styles.clientSummary, pressed && styles.pressed]}
            >
              <Text style={styles.personIcon}>♙</Text>
              <View style={styles.clientDetails}>
                <Text style={styles.clientName}>{customer || 'Client details needed'}</Text>
                {location ? (
                  <Text style={styles.clientAddress}>{location}</Text>
                ) : (
                  <Text style={styles.clientAddress}>Add the client address below.</Text>
                )}
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionHeadingText}>Overview</Text>
          </View>
          <View style={styles.card}>
            <FormInput title="Job title" name="title" control={control} placeholder="Job title" />
            <FormInput
              title="Instructions"
              name="description"
              control={control}
              placeholder="Instructions"
              multiline
            />
            <Text style={styles.fieldLabel}>Task type</Text>
            <View style={styles.taskTypes}>
              {(Object.keys(TASK_TYPE_LABELS) as TaskType[]).map((taskType) => (
                <TouchableOpacity
                  key={taskType}
                  onPress={() => setValue('taskType', taskType, { shouldValidate: true })}
                  style={[
                    styles.taskTypeButton,
                    watch('taskType') === taskType && styles.selectedTaskType,
                  ]}
                >
                  <Text
                    style={[
                      styles.taskTypeText,
                      watch('taskType') === taskType && styles.selectedTaskTypeText,
                    ]}
                  >
                    {TASK_TYPE_LABELS[taskType]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionHeadingText}>Work</Text>
          </View>
          <View style={styles.card}>
            <Text style={styles.workHeading}>Line items</Text>
            {lineItemsLoading ? (
              <ActivityIndicator color="#8DBA19" />
            ) : lineItemsError ? (
              <Text style={styles.errorText}>{lineItemsError}</Text>
            ) : lineItems.length === 0 ? (
              <Text style={styles.emptyText}>No line items are linked to this quote.</Text>
            ) : (
              lineItems.map((item) => (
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
            {lineItems.length > 0 && !lineItemsLoading && !lineItemsError ? (
              <View style={styles.subtotalRow}>
                <Text style={styles.subtotalLabel}>Subtotal</Text>
                <Text style={styles.subtotalValue}>${formatMinorUnitAmount(subtotal)}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.sectionHeading}>
            <Text style={styles.sectionHeadingText}>Schedule</Text>
          </View>
          <View style={styles.card}>
            <View style={styles.scheduleFields}>
              <Pressable
                accessibilityRole="button"
                onPress={() => selectDateField('start')}
                style={[
                  styles.scheduleField,
                  activeScheduleField === 'start' && styles.activeScheduleField,
                ]}
              >
                <Text style={styles.scheduleFieldLabel}>Start date</Text>
                <Text style={styles.scheduleFieldValue}>{formatDate(scheduledStartTime)}</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => selectDateField('end')}
                style={[
                  styles.scheduleField,
                  activeScheduleField === 'end' && styles.activeScheduleField,
                ]}
              >
                <Text style={styles.scheduleFieldLabel}>End date</Text>
                <Text style={styles.scheduleFieldValue}>{formatDate(scheduledEndTime)}</Text>
              </Pressable>
            </View>
            <View style={styles.timeFields}>
              <View style={styles.timeField}>
                <Text style={styles.fieldLabel}>Start time</Text>
                <TextInput
                  accessibilityLabel="Start time"
                  value={startTime}
                  onChangeText={setStartTime}
                  onBlur={() => updateScheduleTime('start', startTime)}
                  placeholder="09:00"
                  keyboardType="numbers-and-punctuation"
                  style={styles.timeInput}
                />
                {errors.scheduledStartTime ? (
                  <Text style={styles.errorText}>{errors.scheduledStartTime.message}</Text>
                ) : null}
              </View>
              <View style={styles.timeField}>
                <Text style={styles.fieldLabel}>End time</Text>
                <TextInput
                  accessibilityLabel="End time"
                  value={endTime}
                  onChangeText={setEndTime}
                  onBlur={() => updateScheduleTime('end', endTime)}
                  placeholder="10:00"
                  keyboardType="numbers-and-punctuation"
                  style={styles.timeInput}
                />
                {errors.scheduledEndTime ? (
                  <Text style={styles.errorText}>{errors.scheduledEndTime.message}</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.calendarHeader}>
              <Text style={styles.monthLabel}>{monthLabel}</Text>
              <View style={styles.monthActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous month"
                  onPress={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1),
                    )
                  }
                  style={styles.monthButton}
                >
                  <Text style={styles.monthButtonText}>‹</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next month"
                  onPress={() =>
                    setCalendarMonth(
                      new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1),
                    )
                  }
                  style={styles.monthButton}
                >
                  <Text style={styles.monthButtonText}>›</Text>
                </Pressable>
              </View>
            </View>
            <View style={styles.calendarGrid}>
              {WEEKDAYS.map((day) => (
                <Text key={day} style={styles.weekday}>
                  {day}
                </Text>
              ))}
              {calendarDays.map((day) => {
                const isCurrentMonth = day.getMonth() === calendarMonth.getMonth();
                const isSelected =
                  activeDate?.getFullYear() === day.getFullYear() &&
                  activeDate.getMonth() === day.getMonth() &&
                  activeDate.getDate() === day.getDate();
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={day.toLocaleDateString()}
                    accessibilityState={{ selected: isSelected }}
                    key={day.toISOString()}
                    onPress={() => selectCalendarDate(day)}
                    style={[styles.calendarDay, isSelected && styles.selectedCalendarDay]}
                  >
                    <Text
                      style={[
                        styles.calendarDayText,
                        !isCurrentMonth && styles.outsideMonthText,
                        isSelected && styles.selectedCalendarDayText,
                      ]}
                    >
                      {day.getDate()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </ScrollView>
        <View style={styles.footer}>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
            onPress={handleSubmit(onSubmit)}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>Save</Text>
            )}
          </Pressable>
        </View>
      </View>

      <Modal
        transparent
        visible={notification.visible}
        animationType="fade"
        onRequestClose={() => setNotification((previous) => ({ ...previous, visible: false }))}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{notification.title}</Text>
            <Text style={styles.modalMessage}>{notification.message}</Text>
            <Pressable
              style={({ pressed }) => [styles.modalButton, pressed && styles.buttonPressed]}
              onPress={() => setNotification((previous) => ({ ...previous, visible: false }))}
            >
              <Text style={styles.modalButtonText}>OK</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  form: { flex: 1, backgroundColor: '#F5F3F6' },
  scroll: { flex: 1 },
  content: { paddingBottom: 16 },
  sectionHeading: {
    paddingHorizontal: 18,
    paddingVertical: 16,
    backgroundColor: '#F5F3F6',
  },
  sectionHeadingText: { color: '#818B94', fontSize: 15 },
  clientCard: { paddingHorizontal: 18, paddingVertical: 14, backgroundColor: '#FFFFFF' },
  clientSummary: { minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 14 },
  pressed: { opacity: 0.75 },
  personIcon: { color: '#818B94', fontSize: 26 },
  clientDetails: { flex: 1, gap: 4 },
  clientName: { color: '#17211F', fontSize: 16, fontWeight: '700' },
  clientAddress: { color: '#667085', fontSize: 14, lineHeight: 20 },
  chevron: { color: '#16805D', fontSize: 28 },
  card: { paddingHorizontal: 18, paddingVertical: 16, backgroundColor: '#FFFFFF', gap: 14 },
  fieldLabel: { color: '#818B94', fontSize: 14 },
  taskTypes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  taskTypeButton: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D5DED9',
    backgroundColor: '#FFFFFF',
  },
  selectedTaskType: { borderColor: '#16805D', backgroundColor: '#F4F8E8' },
  taskTypeText: { color: '#34413D', fontSize: 12, fontWeight: '600' },
  selectedTaskTypeText: { color: '#516E08' },
  workHeading: { color: '#17211F', fontSize: 16, fontWeight: '700' },
  lineItem: { gap: 5, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#ECEEEF' },
  itemName: { color: '#34433D', fontSize: 15 },
  itemDescription: { color: '#77818A', fontSize: 14 },
  itemPriceRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  itemPrice: { color: '#667085', fontSize: 14 },
  itemTotal: { color: '#667085', fontSize: 14 },
  emptyText: { color: '#77818A', fontSize: 14 },
  errorText: { color: '#B42318', fontSize: 13 },
  subtotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
  },
  subtotalLabel: { color: '#34433D', fontSize: 15, fontWeight: '600' },
  subtotalValue: { color: '#34433D', fontSize: 15, fontWeight: '700' },
  scheduleFields: { flexDirection: 'row', gap: 10 },
  scheduleField: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E4E7E9',
  },
  activeScheduleField: { borderColor: '#16805D', backgroundColor: '#FAFCEF' },
  scheduleFieldLabel: { color: '#818B94', fontSize: 12, marginBottom: 4 },
  scheduleFieldValue: { color: '#34433D', fontSize: 14, fontWeight: '600' },
  timeFields: { flexDirection: 'row', gap: 12 },
  timeField: { flex: 1, gap: 6 },
  timeInput: {
    minHeight: 42,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E4E7E9',
    borderRadius: 8,
    color: '#17211F',
    fontSize: 15,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  monthLabel: { color: '#17211F', fontSize: 17, fontWeight: '700' },
  monthActions: { flexDirection: 'row', gap: 8 },
  monthButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  monthButtonText: { color: '#16805D', fontSize: 26, lineHeight: 30 },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  weekday: {
    width: '14.2857%',
    paddingVertical: 10,
    color: '#818B94',
    fontSize: 11,
    textAlign: 'center',
  },
  calendarDay: {
    width: '14.2857%',
    aspectRatio: 1.25,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  selectedCalendarDay: { backgroundColor: '#16805D' },
  calendarDayText: { color: '#34433D', fontSize: 14 },
  outsideMonthText: { color: '#B8BDC2' },
  selectedCalendarDayText: { color: '#FFFFFF', fontWeight: '700' },
  footer: { paddingHorizontal: 18, paddingTop: 10, paddingBottom: 14, backgroundColor: '#FFFFFF' },
  button: {
    minHeight: 52,
    borderRadius: 5,
    paddingHorizontal: 20,
    backgroundColor: '#16805D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonPressed: { opacity: 0.82 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(23, 33, 31, 0.38)',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    maxWidth: 320,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 20,
  },
  modalTitle: { color: '#17211F', fontSize: 18, fontWeight: '800', marginBottom: 8 },
  modalMessage: { color: '#34413D', fontSize: 14, lineHeight: 20, marginBottom: 16 },
  modalButton: {
    alignItems: 'center',
    alignSelf: 'flex-end',
    minWidth: 72,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: '#16805D',
  },
  modalButtonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '800' },
});

export default CreatePostForm;
