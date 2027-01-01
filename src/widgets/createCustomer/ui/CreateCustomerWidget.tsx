import {
  createCustomer,
  CreateCustomerForm,
  type CreateCustomerFormValues,
  CreateCustomerArgs,
} from '@/features/createCustomer';
import { router } from 'expo-router';
import React, { useState } from 'react';

export function CreateCustomerWidget() {
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (values: CreateCustomerFormValues) => {
    setSubmitError(null);
    const args: CreateCustomerArgs = {
      name: [values.firstName, values.lastName]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(' '),
      companyName: values.companyName,
      phone: values.phone,
      email: values.email,
      address: values.address,
      location: values.location,
      latitude: values.latitude ? Number(values.latitude) : undefined,
      longitude: values.longitude ? Number(values.longitude) : undefined,
    };

    try {
      await createCustomer(args);
      router.back();
    } catch (saveError: unknown) {
      setSubmitError(saveError instanceof Error ? saveError.message : 'Unable to save the client.');
    }
  };

  return (
    <CreateCustomerForm
      onCancel={() => router.back()}
      onSubmit={handleSubmit}
      submitError={submitError}
    />
  );
}
