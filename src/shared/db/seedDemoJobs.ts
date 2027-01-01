import { INVOICE_STATUSES } from '@/entities/invoice';
import { PostStatus, type TaskType } from '@/entities/jobPost';
import { QUOTE_STATUSES } from '@/entities/quote';
import { REQUEST_STATUSES } from '@/entities/request';
import { getCurrentLocation } from '@/shared/location';
import { TableNames } from '@/shared/constants/table-names';
import {
  Comment,
  Customer,
  database,
  Invoice,
  InvoiceLineItem,
  JobPost,
  JobReport,
  LineItem,
  Quote,
  Request,
  Team,
} from '@/shared/db';
import { Q } from '@nozbe/watermelondb';

const DEMO_PREFIX = 'uptimev-demo-v1';
const LEGACY_DEMO_PREFIX = 'uptimev-demo-data-v1';
const LEGACY_DEMO_TEAM_ID = 'HiQkosmUT9FvpXa7';
const DEMO_RADIUS_METERS = 10_000;
const EARTH_RADIUS_METERS = 6_371_000;

type Coordinates = {
  latitude: number;
  longitude: number;
};

const demoEntityId = (userId: string, entity: string, index: number) =>
  `${DEMO_PREFIX}-${userId}-${entity}-${index}`;

const demoIds = (userId: string) => ({
  customers: Array.from({ length: 12 }, (_, index) => demoEntityId(userId, 'customer', index + 1)),
  requests: Array.from({ length: 10 }, (_, index) => demoEntityId(userId, 'request', index + 1)),
  quotes: Array.from({ length: 10 }, (_, index) => demoEntityId(userId, 'quote', index + 1)),
  jobs: Array.from({ length: 12 }, (_, index) => demoEntityId(userId, 'job', index + 1)),
  invoices: Array.from({ length: 10 }, (_, index) => demoEntityId(userId, 'invoice', index + 1)),
});

const DEMO_CUSTOMERS = [
  ['Nicole Becker', 'Becker Residence', '+1 202 555 0101', 'nicole@example.test'],
  ['Megan Westwood', 'Westwood Studio', '+1 202 555 0102', 'megan@example.test'],
  ['Joe Flores', 'Flores Holdings', '+1 202 555 0103', 'joe@example.test'],
  ['Jake Murphy', 'Murphy Plumbing', '+1 202 555 0104', 'jake@example.test'],
  ['Olivia Chen', 'Chen & Co.', '+1 202 555 0105', 'olivia@example.test'],
  ['Noah Williams', 'Williams Family', '+1 202 555 0106', 'noah@example.test'],
  ['Emma Thompson', 'Thompson Design', '+1 202 555 0107', 'emma@example.test'],
  ['Liam Brown', 'Brown Residence', '+1 202 555 0108', 'liam@example.test'],
  ['Sophia Garcia', 'Garcia Cafe', '+1 202 555 0109', 'sophia@example.test'],
  ['Ethan Wilson', 'Wilson Workshop', '+1 202 555 0110', 'ethan@example.test'],
  ['Ava Anderson', 'Anderson Gallery', '+1 202 555 0111', 'ava@example.test'],
  ['Lucas Martin', 'Martin Properties', '+1 202 555 0112', 'lucas@example.test'],
] as const;

const DEMO_JOBS: {
  title: string;
  description: string;
  taskType: TaskType;
  status: string;
  customerIndex: number;
  location: string;
  hour: number;
  durationMinutes: number;
}[] = [
  [
    'Mulch delivery and garden visit',
    'Place mulch behind the garage and tidy the work area.',
    'job_visit',
    PostStatus.SCHEDULED,
    0,
    'Edmonton, AB — Demo address 1',
    9,
    90,
  ],
  [
    'Inspect kitchen faucet',
    'Check the leak under the sink and list required fittings.',
    'assessment',
    PostStatus.INPROGRESS,
    1,
    'Edmonton, AB — Demo address 2',
    11,
    60,
  ],
  [
    'Pick up supplies',
    'Collect fittings and sealant from the warehouse.',
    'task',
    PostStatus.SCHEDULED,
    2,
    'Edmonton, AB — Demo address 3',
    13,
    45,
  ],
  [
    'Team safety meeting',
    'Weekly field team check-in and equipment review.',
    'event',
    PostStatus.SCHEDULED,
    3,
    'Edmonton, AB — Demo address 4',
    15,
    60,
  ],
  [
    'Replace exterior light',
    'Install and test a replacement exterior fixture.',
    'job_visit',
    PostStatus.COMPLETED,
    4,
    'Edmonton, AB — Demo address 5',
    8,
    60,
  ],
  [
    'Review service request',
    'Assess the listed issue and prepare an estimate.',
    'assessment',
    PostStatus.OPEN,
    5,
    'Edmonton, AB — Demo address 6',
    16,
    30,
  ],
  [
    'Prepare event equipment',
    'Stage tools and safety equipment for the next event.',
    'task',
    PostStatus.OPEN,
    6,
    'Edmonton, AB — Demo address 7',
    17,
    45,
  ],
  [
    'Repair entry door',
    'Adjust the latch and inspect the door frame.',
    'job_visit',
    PostStatus.COMPLETED,
    7,
    'Edmonton, AB — Demo address 8',
    10,
    75,
  ],
  [
    'Inspect office plumbing',
    'Diagnose low water pressure in the kitchen area.',
    'assessment',
    PostStatus.CANCELED,
    8,
    'Edmonton, AB — Demo address 9',
    14,
    60,
  ],
  [
    'Install workbench',
    'Anchor workbench and verify all fasteners.',
    'job_visit',
    PostStatus.SCHEDULED,
    9,
    'Edmonton, AB — Demo address 10',
    12,
    120,
  ],
  [
    'Gallery lighting check',
    'Test gallery track lighting and replace damaged lamps.',
    'job_visit',
    PostStatus.INPROGRESS,
    10,
    'Edmonton, AB — Demo address 11',
    10,
    90,
  ],
  [
    'Property walkthrough',
    'Complete a pre-renovation inspection checklist.',
    'assessment',
    PostStatus.OPEN,
    11,
    'Edmonton, AB — Demo address 12',
    18,
    45,
  ],
].map(([title, description, taskType, status, customerIndex, location, hour, durationMinutes]) => ({
  title,
  description,
  taskType: taskType as TaskType,
  status: status as string,
  customerIndex: customerIndex as number,
  location: location as string,
  hour: hour as number,
  durationMinutes: durationMinutes as number,
}));

const addMinutes = (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60 * 1000);

function distanceBetweenCoordinates(first: Coordinates, second: Coordinates): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(second.latitude - first.latitude);
  const longitudeDifference = radians(second.longitude - first.longitude);
  const firstLatitude = radians(first.latitude);
  const secondLatitude = radians(second.latitude);
  const haversine =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(firstLatitude) * Math.cos(secondLatitude) * Math.sin(longitudeDifference / 2) ** 2;

  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.sqrt(Math.min(1, Math.max(0, haversine))));
}

function isWithinDemoRadius(point: Coordinates | null, origin: Coordinates): point is Coordinates {
  return (
    point !== null &&
    Number.isFinite(point.latitude) &&
    Number.isFinite(point.longitude) &&
    point.latitude >= -90 &&
    point.latitude <= 90 &&
    point.longitude >= -180 &&
    point.longitude <= 180 &&
    distanceBetweenCoordinates(origin, point) <= DEMO_RADIUS_METERS
  );
}

function randomCoordinatesWithinRadius(
  origin: Coordinates,
  random: () => number = Math.random,
): Coordinates {
  const distance = Math.sqrt(random()) * (DEMO_RADIUS_METERS - 0.01);
  const bearing = random() * 2 * Math.PI;
  const angularDistance = distance / EARTH_RADIUS_METERS;
  const originLatitude = (origin.latitude * Math.PI) / 180;
  const originLongitude = (origin.longitude * Math.PI) / 180;
  const latitudeArgument =
    Math.sin(originLatitude) * Math.cos(angularDistance) +
    Math.cos(originLatitude) * Math.sin(angularDistance) * Math.cos(bearing);
  const destinationLatitude = Math.asin(Math.min(1, Math.max(-1, latitudeArgument)));
  const destinationLongitude =
    originLongitude +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(originLatitude),
      Math.cos(angularDistance) - Math.sin(originLatitude) * Math.sin(destinationLatitude),
    );
  const point = {
    latitude: (destinationLatitude * 180) / Math.PI,
    longitude: (((destinationLongitude * 180) / Math.PI + 540) % 360) - 180,
  };

  if (!isWithinDemoRadius(point, origin)) {
    throw new Error('Generated demo coordinates are outside the 10 km radius.');
  }

  return point;
}

function existingOrRandomCoordinates(
  latitude: number | undefined,
  longitude: number | undefined,
  origin: Coordinates,
): Coordinates {
  const existing =
    latitude === undefined || longitude === undefined ? null : { latitude, longitude };
  return isWithinDemoRadius(existing, origin) ? existing : randomCoordinatesWithinRadius(origin);
}

function isLegacyFixedCoordinate(
  index: number,
  latitude: number | undefined,
  longitude: number | undefined,
): boolean {
  return latitude === 53.5461 + index * 0.003 && longitude === -113.4938 + index * 0.004;
}

function dateFromToday(today: Date, dayOffset: number, hour = 12, minute = 0): Date {
  const date = new Date(today);
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hour, minute, 0, 0);
  return date;
}

async function hasRecord(collectionName: string, id: string): Promise<boolean> {
  const collection = database.collections.get(collectionName);
  const records = await collection.query(Q.where('id', id)).fetch();
  return records.length > 0;
}

export async function clearDemoData(userId?: string): Promise<number> {
  const matchesDemoId = (id: string) => {
    if (id.startsWith(LEGACY_DEMO_PREFIX)) return true;
    if (userId) return id.startsWith(`${DEMO_PREFIX}-${userId}-`);
    return id.startsWith(DEMO_PREFIX);
  };

  let deletedCount = 0;
  await database.write(async () => {
    const invoiceItems = await database
      .get<InvoiceLineItem>(TableNames.INVOICE_LINE_ITEMS)
      .query()
      .fetch();
    const lineItems = await database.get<LineItem>(TableNames.LINE_ITEMS).query().fetch();
    const reports = await database.get<JobReport>(TableNames.JOBREPORTS).query().fetch();
    const comments = await database.get<Comment>(TableNames.COMMENTS).query().fetch();
    const invoices = await database.get<Invoice>(TableNames.INVOICES).query().fetch();
    const jobs = await database.get<JobPost>(TableNames.JOBPOSTS).query().fetch();
    const quotes = await database.get<Quote>(TableNames.QUOTES).query().fetch();
    const requests = await database.get<Request>(TableNames.REQUESTS).query().fetch();
    const customers = await database.get<Customer>(TableNames.CUSTOMERS).query().fetch();
    const teams = await database.get<Team>(TableNames.TEAMS).query().fetch();
    const legacyJobs = jobs.filter(
      (record) =>
        record.customerId === LEGACY_DEMO_PREFIX ||
        record.customerId === `${LEGACY_DEMO_PREFIX}-customer`,
    );
    const legacyJobIds = new Set(legacyJobs.map((record) => record.id));

    const groups = [
      invoiceItems.filter((record) => matchesDemoId(record.id) || matchesDemoId(record.invoiceId)),
      lineItems.filter((record) => matchesDemoId(record.id)),
      reports.filter(
        (record) =>
          matchesDemoId(record.id) ||
          legacyJobIds.has(record.jobId) ||
          matchesDemoId(record.teamId),
      ),
      comments.filter((record) => matchesDemoId(record.id) || legacyJobIds.has(record.jobPostId)),
      invoices.filter((record) => matchesDemoId(record.id)),
      jobs.filter((record) => matchesDemoId(record.id) || legacyJobIds.has(record.id)),
      quotes.filter((record) => matchesDemoId(record.id)),
      requests.filter((record) => matchesDemoId(record.id)),
      customers.filter((record) => matchesDemoId(record.id)),
      teams.filter(
        (record) =>
          record.id === LEGACY_DEMO_TEAM_ID &&
          record.teamName === 'UptimeV Demo Team' &&
          record.id !== userId,
      ),
    ];

    for (const records of groups) {
      deletedCount += records.length;
      if (records.length > 0) {
        await database.batch(...records.map((record) => record.prepareDestroyPermanently()));
      }
    }
  });

  return deletedCount;
}

async function clearLegacyDemoData(): Promise<void> {
  await database.write(async () => {
    const groups = await Promise.all([
      database.get<InvoiceLineItem>(TableNames.INVOICE_LINE_ITEMS).query().fetch(),
      database.get<LineItem>(TableNames.LINE_ITEMS).query().fetch(),
      database.get<JobReport>(TableNames.JOBREPORTS).query().fetch(),
      database.get<Comment>(TableNames.COMMENTS).query().fetch(),
      database.get<Invoice>(TableNames.INVOICES).query().fetch(),
      database.get<JobPost>(TableNames.JOBPOSTS).query().fetch(),
      database.get<Quote>(TableNames.QUOTES).query().fetch(),
      database.get<Request>(TableNames.REQUESTS).query().fetch(),
      database.get<Customer>(TableNames.CUSTOMERS).query().fetch(),
      database.get<Team>(TableNames.TEAMS).query().fetch(),
    ]);

    const [
      invoiceItems,
      lineItems,
      reports,
      comments,
      invoices,
      jobs,
      quotes,
      requests,
      customers,
      teams,
    ] = groups;
    const legacyJobIds = new Set(
      jobs
        .filter(
          (record) =>
            record.customerId === LEGACY_DEMO_PREFIX ||
            record.customerId === `${LEGACY_DEMO_PREFIX}-customer`,
        )
        .map((record) => record.id),
    );

    const deletions = [
      invoiceItems.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      lineItems.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      reports.filter(
        (record) => record.id.startsWith(LEGACY_DEMO_PREFIX) || legacyJobIds.has(record.jobId),
      ),
      comments.filter(
        (record) => record.id.startsWith(LEGACY_DEMO_PREFIX) || legacyJobIds.has(record.jobPostId),
      ),
      invoices.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      jobs.filter(
        (record) => record.id.startsWith(LEGACY_DEMO_PREFIX) || legacyJobIds.has(record.id),
      ),
      quotes.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      requests.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      customers.filter((record) => record.id.startsWith(LEGACY_DEMO_PREFIX)),
      teams.filter(
        (record) => record.id === LEGACY_DEMO_TEAM_ID && record.teamName === 'UptimeV Demo Team',
      ),
    ].flat();

    if (deletions.length > 0) {
      await database.batch(...deletions.map((record) => record.prepareDestroyPermanently()));
    }
  });
}

export async function seedDemoJobs(userId: string): Promise<number> {
  const trimmedUserId = userId.trim();
  if (!trimmedUserId) throw new Error('A current user ID is required to seed demo data.');

  const location = await getCurrentLocation();
  const origin = {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  };
  if (!isWithinDemoRadius(origin, origin)) {
    throw new Error('Current location coordinates are unavailable or invalid.');
  }

  const ids = demoIds(trimmedUserId);
  const DEMO_CUSTOMER_IDS = ids.customers;
  const DEMO_REQUEST_IDS = ids.requests;
  const DEMO_QUOTE_IDS = ids.quotes;
  const DEMO_JOB_IDS = ids.jobs;
  const DEMO_INVOICE_IDS = ids.invoices;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dateAt = (dayOffset: number, hour = 12, minute = 0) =>
    dateFromToday(today, dayOffset, hour, minute);
  const scheduledAt = (dayOffset: number, hour: number) => dateAt(dayOffset, hour);

  await clearLegacyDemoData();

  let createdCount = 0;

  await database.write(async () => {
    const teams = database.get<Team>(TableNames.TEAMS);
    const [existingTeam] = await teams.query(Q.where('id', trimmedUserId)).fetch();
    if (!existingTeam) {
      await teams.create((team) => {
        team._raw.id = trimmedUserId;
        team.teamName = 'UptimeV Demo Team';
        team.membersCount = 6;
        team.status = 'active';
        team.createdAt = dateAt(0);
        team.updatedAt = dateAt(0);
      });
      createdCount += 1;
    } else if (existingTeam.teamName === 'UptimeV Demo Team') {
      await existingTeam.update((team) => {
        team.status = 'active';
        team.createdAt = dateAt(0);
        team.updatedAt = dateAt(0);
      });
    }

    const customers = database.get<Customer>(TableNames.CUSTOMERS);
    for (const [index, customer] of DEMO_CUSTOMERS.entries()) {
      const id = DEMO_CUSTOMER_IDS[index];
      const [existingCustomer] = await customers.query(Q.where('id', id)).fetch();
      const coordinates =
        existingCustomer &&
        isLegacyFixedCoordinate(index, existingCustomer.latitude, existingCustomer.longitude)
          ? randomCoordinatesWithinRadius(origin)
          : existingOrRandomCoordinates(
              existingCustomer?.latitude,
              existingCustomer?.longitude,
              origin,
            );
      if (existingCustomer) {
        if (
          existingCustomer.latitude !== coordinates.latitude ||
          existingCustomer.longitude !== coordinates.longitude
        ) {
          await existingCustomer.update((record) => {
            record.latitude = coordinates.latitude;
            record.longitude = coordinates.longitude;
          });
        }
        continue;
      }
      await customers.create((record) => {
        record._raw.id = id;
        record.name = customer[0];
        record.companyName = customer[1];
        record.phone = customer[2];
        record.email = customer[3];
        record.address = `Demo address ${index + 1}, Edmonton, AB`;
        record.location = `Edmonton, AB — Demo address ${index + 1}`;
        record.latitude = coordinates.latitude;
        record.longitude = coordinates.longitude;
      });
      createdCount += 1;
    }

    const requests = database.get<Request>(TableNames.REQUESTS);
    for (let index = 0; index < DEMO_REQUEST_IDS.length; index += 1) {
      const id = DEMO_REQUEST_IDS[index];
      const preferredVisitDate = dateAt((index % 10) + 2, 9 + (index % 8));
      const backupVisitDate = dateAt((index % 10) + 4, 13);
      const createdAt = dateAt(index % 7, 0);
      const updatedAt = dateAt((index % 7) + 1, 0);
      const [existingRequest] = await requests.query(Q.where('id', id)).fetch();
      if (existingRequest) {
        await existingRequest.update((request) => {
          request.preferredVisitDate = preferredVisitDate;
          request.backupVisitDate = backupVisitDate;
          request.createdAt = createdAt;
          request.updatedAt = updatedAt;
        });
        continue;
      }
      await requests.create((request) => {
        request._raw.id = id;
        request.customerId = DEMO_CUSTOMER_IDS[index];
        request.title = `Demo service request ${index + 1}`;
        request.serviceDetails = `Assessment or repair service for ${DEMO_CUSTOMERS[index][0]}.`;
        request.preferredVisitDate = preferredVisitDate;
        request.backupVisitDate = backupVisitDate;
        request.preferredTimeOfDay = (['morning', 'afternoon', 'anytime'] as const)[index % 3];
        request.assessmentDetails =
          index % 2 === 0 ? 'Initial remote assessment completed.' : undefined;
        request.status = (
          [
            REQUEST_STATUSES.NEW,
            REQUEST_STATUSES.COMPLETED,
            REQUEST_STATUSES.REJECTED,
            REQUEST_STATUSES.CANCELLED,
          ] as const
        )[index % 4];
        request.createdAt = createdAt;
        request.updatedAt = updatedAt;
      });
      createdCount += 1;
    }

    const quotes = database.get<Quote>(TableNames.QUOTES);
    for (let index = 0; index < DEMO_QUOTE_IDS.length; index += 1) {
      const id = DEMO_QUOTE_IDS[index];
      const createdAt = dateAt(index % 7, 0);
      const updatedAt = dateAt((index % 7) + 1, 0);
      const [existingQuote] = await quotes.query(Q.where('id', id)).fetch();
      if (existingQuote) {
        await existingQuote.update((quote) => {
          quote.createdAt = createdAt;
          quote.updatedAt = updatedAt;
        });
        continue;
      }
      const subtotal = 18000 + index * 4750;
      const discount = index % 3 === 0 ? 1000 : 0;
      const tax = Math.round((subtotal - discount) * 0.05);
      await quotes.create((quote) => {
        quote._raw.id = id;
        quote.requestId = DEMO_REQUEST_IDS[index];
        quote.customerId = DEMO_CUSTOMER_IDS[index];
        quote.title = `Demo estimate ${index + 1}`;
        quote.total = subtotal - discount + tax;
        quote.discount = discount;
        quote.discountPercent = discount > 0 ? 5 : 0;
        quote.tax = tax;
        quote.requiredDeposit = Math.round((subtotal - discount + tax) * 0.25);
        quote.clientMessage = 'Thank you for choosing UptimeV. This is demo pricing.';
        quote.status = (
          [
            QUOTE_STATUSES.DRAFT,
            QUOTE_STATUSES.SENT,
            QUOTE_STATUSES.APPROVED,
            QUOTE_STATUSES.REJECTED,
            QUOTE_STATUSES.CHANGES_REQUESTED,
            QUOTE_STATUSES.EXPIRED,
          ] as const
        )[index % 6];
        quote.createdAt = createdAt;
        quote.updatedAt = updatedAt;
      });
      createdCount += 1;
    }

    const lineItems = database.get<LineItem>(TableNames.LINE_ITEMS);
    for (let quoteIndex = 0; quoteIndex < DEMO_QUOTE_IDS.length; quoteIndex += 1) {
      for (let itemIndex = 0; itemIndex < 3; itemIndex += 1) {
        const id = `${DEMO_PREFIX}-quote-line-${quoteIndex + 1}-${itemIndex + 1}`;
        if (await hasRecord(TableNames.LINE_ITEMS, id)) continue;
        await lineItems.create((item) => {
          item._raw.id = id;
          item.quoteId = DEMO_QUOTE_IDS[quoteIndex];
          item.name = ['Labor', 'Replacement part', 'Service visit'][itemIndex];
          item.description = `Demo ${['labor', 'replacement part', 'service visit'][itemIndex]} for estimate ${quoteIndex + 1}.`;
          item.unitPrice = [8500, 4200, 2400][itemIndex] + quoteIndex * 250;
          item.quantity = itemIndex === 1 ? 2 : 1;
        });
        createdCount += 1;
      }
    }

    const jobs = database.get<JobPost>(TableNames.JOBPOSTS);
    for (const [index, demoJob] of DEMO_JOBS.entries()) {
      const id = DEMO_JOB_IDS[index];
      const customer = DEMO_CUSTOMERS[demoJob.customerIndex];
      const scheduleDayOffset = index % 7;
      const start =
        demoJob.status === PostStatus.CANCELED
          ? undefined
          : scheduledAt(scheduleDayOffset, demoJob.hour);
      const end = start === undefined ? undefined : addMinutes(start, demoJob.durationMinutes);
      const createdAt = dateAt(Math.min(index % 4, scheduleDayOffset), 0);
      const updatedAt = dateAt(Math.min(index % 4, scheduleDayOffset) + 1, 0);
      const scheduledStartTime = start?.getTime();
      const scheduledEndTime = end?.getTime();
      const [existingJob] = await jobs.query(Q.where('id', id)).fetch();
      const coordinates =
        existingJob && isLegacyFixedCoordinate(index, existingJob.latitude, existingJob.longitude)
          ? randomCoordinatesWithinRadius(origin)
          : existingOrRandomCoordinates(existingJob?.latitude, existingJob?.longitude, origin);
      if (existingJob) {
        await existingJob.update((post) => {
          post.scheduledStartTime = scheduledStartTime;
          post.scheduledEndTime = scheduledEndTime;
          post.createdAt = createdAt;
          post.updatedAt = updatedAt;
          post.latitude = coordinates.latitude;
          post.longitude = coordinates.longitude;
        });
        continue;
      }
      await jobs.create((post) => {
        post._raw.id = id;
        post.title = demoJob.title;
        post.description = demoJob.description;
        post.status = demoJob.status;
        post.taskType = demoJob.taskType;
        post.timeSpent =
          demoJob.status === PostStatus.INPROGRESS
            ? 1320
            : demoJob.status === PostStatus.COMPLETED
              ? demoJob.durationMinutes * 60
              : 0;
        post.customerId = DEMO_CUSTOMER_IDS[demoJob.customerIndex];
        post.customer = customer[0];
        post.customerPhone = customer[2];
        post.location = demoJob.location;
        post.assignedTeamId = demoJob.status === PostStatus.OPEN ? undefined : trimmedUserId;
        post.quoteId =
          demoJob.status === PostStatus.SCHEDULED || demoJob.status === PostStatus.INPROGRESS
            ? DEMO_QUOTE_IDS[index % DEMO_QUOTE_IDS.length]
            : undefined;
        post.scheduledStartTime = scheduledStartTime;
        post.scheduledEndTime = scheduledEndTime;
        post.latitude = coordinates.latitude;
        post.longitude = coordinates.longitude;
        post.createdAt = createdAt;
        post.updatedAt = updatedAt;
      });
      createdCount += 1;
    }

    const comments = database.get<Comment>(TableNames.COMMENTS);
    for (let jobIndex = 0; jobIndex < DEMO_JOB_IDS.length; jobIndex += 1) {
      for (let commentIndex = 0; commentIndex < 2; commentIndex += 1) {
        const id = `${DEMO_PREFIX}-comment-${jobIndex + 1}-${commentIndex + 1}`;
        const createdAt = dateAt(jobIndex % 12, 10 + commentIndex);
        const [existingComment] = await comments.query(Q.where('id', id)).fetch();
        if (existingComment) {
          await existingComment.update((comment) => {
            comment.createdAt = createdAt;
          });
          continue;
        }
        await comments.create((comment) => {
          comment._raw.id = id;
          comment.jobPostId = DEMO_JOB_IDS[jobIndex];
          comment.comment =
            commentIndex === 0
              ? 'Demo team note: access instructions have been reviewed.'
              : 'Customer confirmed the preferred arrival window.';
          comment.createdAt = createdAt;
        });
        createdCount += 1;
      }
    }

    const reports = database.get<JobReport>(TableNames.JOBREPORTS);
    for (let index = 0; index < 6; index += 1) {
      const jobIndex = [4, 7, 1, 10, 4, 7][index];
      const id = `${DEMO_PREFIX}-report-${index + 1}`;
      const reportJob = DEMO_JOBS[jobIndex];
      const arrivalAt = scheduledAt(jobIndex % 7, reportJob.hour);
      const startedAt = addMinutes(arrivalAt, 10);
      const finishedAt = addMinutes(arrivalAt, 70);
      const [existingReport] = await reports.query(Q.where('id', id)).fetch();
      if (existingReport) {
        await existingReport.update((report) => {
          report.arrival_at = arrivalAt;
          report.started_at = startedAt;
          report.finished_at = finishedAt;
        });
        continue;
      }
      await reports.create((report) => {
        report._raw.id = id;
        report.jobId = DEMO_JOB_IDS[jobIndex];
        report.teamId = trimmedUserId;
        report.description = `Demo completion report ${index + 1}: work completed and area checked.`;
        report.arrival_at = arrivalAt;
        report.started_at = startedAt;
        report.finished_at = finishedAt;
      });
      createdCount += 1;
    }

    const invoices = database.get<Invoice>(TableNames.INVOICES);
    for (let index = 0; index < DEMO_INVOICE_IDS.length; index += 1) {
      const id = DEMO_INVOICE_IDS[index];
      const issuedDate = dateAt(index % 7, 0);
      const dueDate = dateAt((index % 7) + 14, 0);
      const serviceDate = dateAt(index % 7, 9);
      const createdAt = issuedDate;
      const updatedAt = dateAt((index % 7) + 1, 0);
      const [existingInvoice] = await invoices.query(Q.where('id', id)).fetch();
      if (existingInvoice) {
        await existingInvoice.update((invoice) => {
          invoice.issuedDate = issuedDate;
          invoice.dueDate = dueDate;
          invoice.serviceDate = serviceDate;
          invoice.createdAt = createdAt;
          invoice.updatedAt = updatedAt;
        });
        continue;
      }
      const subtotal = 25000 + index * 3200;
      const discount = index % 4 === 0 ? 1500 : 0;
      const tax = Math.round((subtotal - discount) * 0.05);
      const amountPaid = index % 3 === 0 ? subtotal - discount + tax : index % 3 === 1 ? 10000 : 0;
      const total = subtotal - discount + tax;
      await invoices.create((invoice) => {
        invoice._raw.id = id;
        invoice.invoiceNumber = `DEMO-${String(index + 1).padStart(4, '0')}`;
        invoice.clientId = DEMO_CUSTOMER_IDS[index];
        invoice.jobId = DEMO_JOB_IDS[index % DEMO_JOB_IDS.length];
        invoice.subject = `Demo services for ${DEMO_CUSTOMERS[index][0]}`;
        invoice.issuedDate = issuedDate;
        invoice.dueDate = dueDate;
        invoice.serviceDate = serviceDate;
        invoice.billingAddress = `Billing address ${index + 1}, Edmonton, AB`;
        invoice.propertyAddress = `Demo property ${index + 1}, Edmonton, AB`;
        invoice.salespersonId = trimmedUserId;
        invoice.subtotal = subtotal;
        invoice.discount = discount;
        invoice.tax = tax;
        invoice.deposit = Math.round(total * 0.25);
        invoice.total = total;
        invoice.amountPaid = amountPaid;
        invoice.balanceDue = total - amountPaid;
        invoice.clientMessage = 'Demo invoice — no real payment is due.';
        invoice.termsAndConditions = 'Demo terms for local development only.';
        invoice.allowPartialPayments = true;
        invoice.paymentMethods = ['card', 'cash', 'bank_transfer'];
        invoice.attachments = [];
        invoice.status = (
          [
            INVOICE_STATUSES.DRAFT,
            INVOICE_STATUSES.AWAITING_PAYMENT,
            INVOICE_STATUSES.PAST_DUE,
            INVOICE_STATUSES.PAID,
            INVOICE_STATUSES.BAD_DEBT,
          ] as const
        )[index % 5];
        invoice.createdAt = createdAt;
        invoice.updatedAt = updatedAt;
      });
      createdCount += 1;
    }

    const invoiceItems = database.get<InvoiceLineItem>(TableNames.INVOICE_LINE_ITEMS);
    for (let invoiceIndex = 0; invoiceIndex < DEMO_INVOICE_IDS.length; invoiceIndex += 1) {
      for (let itemIndex = 0; itemIndex < 3; itemIndex += 1) {
        const id = `${DEMO_PREFIX}-invoice-line-${invoiceIndex + 1}-${itemIndex + 1}`;
        if (await hasRecord(TableNames.INVOICE_LINE_ITEMS, id)) continue;
        await invoiceItems.create((item) => {
          item._raw.id = id;
          item.invoiceId = DEMO_INVOICE_IDS[invoiceIndex];
          item.description = ['Service labor', 'Parts and materials', 'Site cleanup'][itemIndex];
          item.quantity = itemIndex === 1 ? 2 : 1;
          item.unitPrice = [12000, 3500, 2500][itemIndex] + invoiceIndex * 200;
          item.taxable = true;
        });
        createdCount += 1;
      }
    }
  });

  return createdCount;
}
