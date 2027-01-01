import { TableNames } from '@/shared/constants/table-names';
import { Customer, database } from '@/shared/db';
import type { CreateCustomerArgs } from '../types';

export async function createCustomer({
  name,
  companyName,
  phone,
  email,
  address,
  location,
  latitude,
  longitude,
}: CreateCustomerArgs): Promise<Customer> {
  const normalizedName = name.trim();
  if (!normalizedName) {
    throw new Error('Client name is required.');
  }

  return database.write(() =>
    database.get<Customer>(TableNames.CUSTOMERS).create((customer) => {
      customer.name = normalizedName;
      customer.companyName = companyName?.trim() || undefined;
      customer.phone = phone?.trim() || undefined;
      customer.email = email?.trim() || undefined;
      customer.address = address?.trim() || undefined;
      customer.location = location?.trim() || undefined;
      customer.latitude = latitude;
      customer.longitude = longitude;
    }),
  );
}
