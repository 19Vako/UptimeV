import { zodResolver } from '@hookform/resolvers/zod';
import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Controller, useForm, type Control } from 'react-hook-form';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type KeyboardTypeOptions,
  View,
} from 'react-native';
import { createCustomerSchema, type CreateCustomerFormValues } from '../types';

type Props = {
  onSubmit: (values: CreateCustomerFormValues) => Promise<void>;
  onCancel: () => void;
  submitError: string | null;
};

type FieldName = keyof CreateCustomerFormValues;

type FormFieldProps = {
  name: FieldName;
  placeholder: string;
  control: Control<CreateCustomerFormValues>;
  icon?: React.ComponentProps<typeof Ionicons>['name'];
  iconPlaceholder?: boolean;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
};

function FormField({
  name,
  placeholder,
  control,
  icon,
  iconPlaceholder,
  keyboardType,
  multiline,
  autoCapitalize = 'sentences',
}: FormFieldProps) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <View style={styles.fieldContainer}>
          <View style={styles.fieldRow}>
            {icon ? <Ionicons name={icon} size={22} color="#7C858D" /> : null}
            {!icon && iconPlaceholder ? <View style={styles.iconPlaceholder} /> : null}
            <TextInput
              accessibilityLabel={placeholder}
              autoCapitalize={autoCapitalize}
              keyboardType={keyboardType}
              multiline={multiline}
              onBlur={onBlur}
              onChangeText={onChange}
              placeholder={placeholder}
              placeholderTextColor="#8B9096"
              style={[styles.input, multiline && styles.multilineInput, error && styles.inputError]}
              value={value}
            />
          </View>
          {error ? <Text style={styles.fieldError}>{error.message}</Text> : null}
        </View>
      )}
    />
  );
}

type ExpandableFieldProps = {
  label: string;
  icon: React.ComponentProps<typeof Ionicons>['name'];
  expanded: boolean;
  onPress: () => void;
};

function ExpandableField({ label, icon, expanded, onPress }: ExpandableFieldProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ expanded }}
      onPress={onPress}
      style={styles.expandableField}
    >
      <Ionicons name={icon} size={22} color="#7C858D" />
      <Text style={styles.expandableLabel}>{label}</Text>
      <Ionicons name={expanded ? 'remove-outline' : 'add-outline'} size={20} color="#8EA923" />
    </Pressable>
  );
}

export default function CreateCustomerForm({ onSubmit, onCancel, submitError }: Props) {
  const [expanded, setExpanded] = useState({
    companyName: false,
    phone: false,
    email: false,
    location: false,
    coordinates: false,
  });
  const {
    control,
    handleSubmit,
    watch,
    formState: { isSubmitting },
  } = useForm<CreateCustomerFormValues>({
    resolver: zodResolver(createCustomerSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      companyName: '',
      phone: '',
      email: '',
      address: '',
      location: '',
      latitude: '',
      longitude: '',
    },
  });
  const canSave = Boolean(watch('firstName').trim()) && !isSubmitting;

  const toggle = (field: keyof typeof expanded) => {
    setExpanded((current) => ({ ...current, [field]: !current[field] }));
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.container}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={8}
          onPress={onCancel}
          style={styles.headerSide}
        >
          <Ionicons name="close" size={27} color="#17191B" />
        </Pressable>
        <Text style={styles.headerTitle}>New client</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Save client"
          accessibilityState={{ disabled: !canSave, busy: isSubmitting }}
          disabled={!canSave}
          onPress={() => void handleSubmit(onSubmit)()}
          style={styles.headerSide}
        >
          <Text style={[styles.saveText, !canSave && styles.saveTextDisabled]}>
            {isSubmitting ? 'Saving…' : 'Save'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            Alert.alert('Contacts unavailable', 'Contact import is not available yet.')
          }
          style={styles.contactsButton}
        >
          <Ionicons name="person-circle-outline" size={22} color="#91AD23" />
          <Text style={styles.contactsText}>Add From Contacts</Text>
        </Pressable>

        <View style={styles.section}>
          <FormField
            name="firstName"
            placeholder="First name"
            control={control}
            icon="person-outline"
            autoCapitalize="words"
          />
          <FormField
            name="lastName"
            placeholder="Last name"
            control={control}
            iconPlaceholder
            autoCapitalize="words"
          />
          <ExpandableField
            label="Add Company Name"
            icon="business-outline"
            expanded={expanded.companyName}
            onPress={() => toggle('companyName')}
          />
          {expanded.companyName ? (
            <FormField
              name="companyName"
              placeholder="Company name"
              control={control}
              icon="business-outline"
            />
          ) : null}
        </View>

        <View style={styles.section}>
          <ExpandableField
            label="Add Phone Number"
            icon="call-outline"
            expanded={expanded.phone}
            onPress={() => toggle('phone')}
          />
          {expanded.phone ? (
            <FormField
              name="phone"
              placeholder="Phone number"
              control={control}
              icon="call-outline"
              keyboardType="phone-pad"
            />
          ) : null}
          <ExpandableField
            label="Add Email"
            icon="mail-outline"
            expanded={expanded.email}
            onPress={() => toggle('email')}
          />
          {expanded.email ? (
            <FormField
              name="email"
              placeholder="Email"
              control={control}
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          ) : null}
          <ExpandableField
            label="Add Additional Info"
            icon="list-outline"
            expanded={expanded.location}
            onPress={() => toggle('location')}
          />
          {expanded.location ? (
            <FormField
              name="location"
              placeholder="Additional location details"
              control={control}
              icon="list-outline"
              multiline
            />
          ) : null}
        </View>

        <View style={styles.section}>
          <FormField
            name="address"
            placeholder="Property address"
            control={control}
            icon="location-outline"
          />
          <ExpandableField
            label="Add Additional Property Info"
            icon="list-outline"
            expanded={expanded.coordinates}
            onPress={() => toggle('coordinates')}
          />
          {expanded.coordinates ? (
            <>
              <FormField
                name="latitude"
                placeholder="Latitude"
                control={control}
                keyboardType="decimal-pad"
                autoCapitalize="none"
              />
              <FormField
                name="longitude"
                placeholder="Longitude"
                control={control}
                keyboardType="decimal-pad"
                autoCapitalize="none"
              />
            </>
          ) : null}
        </View>

        {submitError ? (
          <Text accessibilityRole="alert" style={styles.submitError}>
            {submitError}
          </Text>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F6F5F7' },
  header: {
    minHeight: 54,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E6E6E8',
  },
  headerSide: { width: 68, minHeight: 44, justifyContent: 'center' },
  headerTitle: { color: '#17191B', fontSize: 17, fontWeight: '700' },
  saveText: { color: '#8EA923', fontSize: 16, fontWeight: '600', textAlign: 'right' },
  saveTextDisabled: { color: '#8B9096' },
  content: { paddingBottom: 24 },
  contactsButton: {
    minHeight: 56,
    marginHorizontal: 18,
    marginTop: 18,
    marginBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#B9C97A',
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
  },
  contactsText: { color: '#8EA923', fontSize: 16, fontWeight: '700' },
  section: {
    marginBottom: 12,
    paddingHorizontal: 22,
    paddingVertical: 18,
    backgroundColor: '#FFFFFF',
  },
  fieldContainer: { marginBottom: 4 },
  fieldRow: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  iconPlaceholder: { width: 22 },
  input: {
    flex: 1,
    minHeight: 52,
    paddingHorizontal: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#BFC2C5',
    color: '#17191B',
    fontSize: 16,
  },
  multilineInput: { minHeight: 82, textAlignVertical: 'top', paddingTop: 14 },
  inputError: { borderBottomColor: '#B42318' },
  fieldError: { marginLeft: 40, marginTop: 4, color: '#B42318', fontSize: 12 },
  expandableField: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
  },
  expandableLabel: { flex: 1, color: '#8EA923', fontSize: 16, fontWeight: '700' },
  submitError: {
    marginHorizontal: 22,
    marginBottom: 12,
    color: '#B42318',
    fontSize: 14,
    textAlign: 'center',
  },
});
