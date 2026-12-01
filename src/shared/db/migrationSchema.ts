import {
  addColumns,
  createTable,
  schemaMigrations,
  unsafeExecuteSql,
} from '@nozbe/watermelondb/Schema/migrations';
import { TableNames } from '../constants/table-names';

export default schemaMigrations({
  migrations: [
    {
      toVersion: 2,
      steps: [
        addColumns({
          table: TableNames.JOBPOSTS,
          columns: [
            { name: 'task_type', type: 'string', isOptional: true },
            { name: 'time_spent', type: 'number', isOptional: true },
            { name: 'start_time', type: 'number', isOptional: true },
            { name: 'end_time', type: 'number', isOptional: true },
            { name: 'scheduled_start_time', type: 'number', isOptional: true },
            { name: 'scheduled_end_time', type: 'number', isOptional: true },
            { name: 'customer_phone', type: 'string', isOptional: true },
          ],
        }),
      ],
    },
    {
      toVersion: 3,
      steps: [
        addColumns({
          table: TableNames.TEAMS,
          columns: [{ name: 'owner_id', type: 'string', isOptional: true }],
        }),
      ],
    },
    {
      toVersion: 4,
      steps: [
        unsafeExecuteSql(
          'UPDATE job_posts SET assigned_team_id = (SELECT owner_id FROM teams WHERE teams.id = job_posts.assigned_team_id) WHERE assigned_team_id IN (SELECT id FROM teams WHERE owner_id IS NOT NULL AND owner_id != id);',
        ),
        unsafeExecuteSql(
          'UPDATE job_reports SET team_id = (SELECT owner_id FROM teams WHERE teams.id = job_reports.team_id) WHERE team_id IN (SELECT id FROM teams WHERE owner_id IS NOT NULL AND owner_id != id);',
        ),
        unsafeExecuteSql(
          'UPDATE teams SET id = owner_id WHERE owner_id IS NOT NULL AND owner_id != id AND NOT EXISTS (SELECT 1 FROM teams AS existing WHERE existing.id = teams.owner_id);',
        ),
      ],
    },
    {
      toVersion: 5,
      steps: [
        createTable({
          name: TableNames.REQUESTS,
          columns: [
            { name: 'customer_id', type: 'string', isOptional: true },
            { name: 'title', type: 'string' },
            { name: 'service_details', type: 'string' },
            { name: 'preferred_visit_date', type: 'number' },
            { name: 'backup_visit_date', type: 'number', isOptional: true },
            { name: 'preferred_time_of_day', type: 'string' },
            { name: 'assessment_details', type: 'string', isOptional: true },
            { name: 'status', type: 'string' },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
          ],
        }),
      ],
    },
    {
      toVersion: 6,
      steps: [
        createTable({
          name: TableNames.QUOTES,
          columns: [
            { name: 'request_id', type: 'string', isOptional: true },
            { name: 'customer_id', type: 'string', isOptional: true },
            { name: 'title', type: 'string' },
            { name: 'total', type: 'number' },
            { name: 'discount', type: 'number' },
            { name: 'tax', type: 'number' },
            { name: 'required_deposit', type: 'number' },
            { name: 'client_message', type: 'string', isOptional: true },
            { name: 'status', type: 'string' },
            { name: 'signature_url', type: 'string', isOptional: true },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
          ],
        }),
      ],
    },
    {
      toVersion: 7,
      steps: [
        createTable({
          name: TableNames.LINE_ITEMS,
          columns: [
            { name: 'quote_id', type: 'string' },
            { name: 'name', type: 'string' },
            { name: 'description', type: 'string' },
            { name: 'unit_price', type: 'number' },
            { name: 'quantity', type: 'number' },
            { name: 'photo_url', type: 'string', isOptional: true },
          ],
        }),
      ],
    },
    {
      toVersion: 8,
      steps: [
        createTable({
          name: TableNames.INVOICES,
          columns: [
            { name: 'invoice_number', type: 'string' },
            { name: 'client_id', type: 'string' },
            { name: 'job_id', type: 'string', isOptional: true },
            { name: 'subject', type: 'string' },
            { name: 'issued_date', type: 'number' },
            { name: 'due_date', type: 'number' },
            { name: 'service_date', type: 'number' },
            { name: 'billing_address', type: 'string' },
            { name: 'property_address', type: 'string' },
            { name: 'salesperson_id', type: 'string' },
            { name: 'subtotal', type: 'number' },
            { name: 'discount', type: 'number' },
            { name: 'tax', type: 'number' },
            { name: 'deposit', type: 'number' },
            { name: 'total', type: 'number' },
            { name: 'amount_paid', type: 'number' },
            { name: 'balance_due', type: 'number' },
            { name: 'client_message', type: 'string', isOptional: true },
            { name: 'terms_and_conditions', type: 'string', isOptional: true },
            { name: 'allow_partial_payments', type: 'boolean' },
            { name: 'payment_methods', type: 'string' },
            { name: 'attachments', type: 'string', isOptional: true },
            { name: 'customer_signature', type: 'string', isOptional: true },
            { name: 'status', type: 'string' },
            { name: 'created_at', type: 'number' },
            { name: 'updated_at', type: 'number' },
          ],
        }),
        createTable({
          name: TableNames.INVOICE_LINE_ITEMS,
          columns: [
            { name: 'invoice_id', type: 'string' },
            { name: 'description', type: 'string' },
            { name: 'quantity', type: 'number' },
            { name: 'unit_price', type: 'number' },
            { name: 'taxable', type: 'boolean' },
          ],
        }),
      ],
    },
    {
      toVersion: 9,
      steps: [
        addColumns({
          table: TableNames.QUOTES,
          columns: [{ name: 'discount_percent', type: 'number', isOptional: true }],
        }),
      ],
    },
    {
      toVersion: 10,
      steps: [unsafeExecuteSql("UPDATE requests SET status = 'new' WHERE status = 'in_progress';")],
    },
    {
      toVersion: 11,
      steps: [
        addColumns({
          table: TableNames.JOBPOSTS,
          columns: [{ name: 'quote_id', type: 'string', isOptional: true }],
        }),
      ],
    },
    {
      toVersion: 12,
      steps: [
        createTable({
          name: TableNames.CUSTOMERS,
          columns: [
            { name: 'name', type: 'string' },
            { name: 'company_name', type: 'string', isOptional: true },
            { name: 'phone', type: 'string', isOptional: true },
            { name: 'email', type: 'string', isOptional: true },
            { name: 'address', type: 'string', isOptional: true },
            { name: 'location', type: 'string', isOptional: true },
            { name: 'latitude', type: 'number', isOptional: true },
            { name: 'longitude', type: 'number', isOptional: true },
          ],
        }),
      ],
    },
  ],
});
