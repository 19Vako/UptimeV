import { TableNames } from '@/shared/constants/table-names';
import { Model } from '@nozbe/watermelondb';
import { field, text } from '@nozbe/watermelondb/decorators';

export default class Customer extends Model {
  static table = TableNames.CUSTOMERS;

  @text('name') name!: string;
  @text('company_name') companyName?: string;
  @text('phone') phone?: string;
  @text('email') email?: string;
  @text('address') address?: string;
  @text('location') location?: string;
  @field('latitude') latitude?: number;
  @field('longitude') longitude?: number;
}
