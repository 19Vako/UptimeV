import { TableNames } from '@/shared/constants/table-names';
import { database, Quote } from '@/shared/db';

export const getQuoteById = (id: string): Promise<Quote> => {
  return database.get<Quote>(TableNames.QUOTES).find(id);
};
