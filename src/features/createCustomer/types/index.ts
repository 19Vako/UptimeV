import { z } from 'zod';

const optionalPhone = z
  .string()
  .trim()
  .refine((value) => !value || /^\+?[\d\s().-]{7,20}$/.test(value), {
    message: 'Enter a valid phone number.',
  });

const optionalLatitude = z
  .string()
  .trim()
  .refine(
    (value) =>
      !value || (Number.isFinite(Number(value)) && Number(value) >= -90 && Number(value) <= 90),
    {
      message: 'Latitude must be between -90 and 90.',
    },
  );

const optionalLongitude = z
  .string()
  .trim()
  .refine(
    (value) =>
      !value || (Number.isFinite(Number(value)) && Number(value) >= -180 && Number(value) <= 180),
    {
      message: 'Longitude must be between -180 and 180.',
    },
  );

export const createCustomerSchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required.').max(100),
    lastName: z.string().trim().max(100),
    companyName: z.string().trim().max(150),
    phone: optionalPhone,
    email: z
      .string()
      .trim()
      .refine((value) => !value || z.email().safeParse(value).success, {
        message: 'Enter a valid email address.',
      }),
    address: z.string().trim().max(300),
    location: z.string().trim().max(1000),
    latitude: optionalLatitude,
    longitude: optionalLongitude,
  })
  .refine(({ latitude, longitude }) => Boolean(latitude) === Boolean(longitude), {
    message: 'Enter both coordinates.',
    path: ['longitude'],
  });

export type CreateCustomerFormValues = z.infer<typeof createCustomerSchema>;

export interface CreateCustomerArgs {
  name: string;
  companyName?: string;
  phone?: string;
  email?: string;
  address?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
}
