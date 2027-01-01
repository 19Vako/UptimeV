import { CreatePostForm } from '@/features/createPost';
import { TableNames } from '@/shared/constants/table-names';
import { database, LineItem, Quote, Request } from '@/shared/db';
import { Q } from '@nozbe/watermelondb';
import React, { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

type Props = {
  quoteId?: string;
  customerId?: string;
};

type MockCustomer = {
  customer: string;
  location: string;
  customerPhone?: string;
  latitude?: number;
  longitude?: number;
};

const MOCK_CUSTOMERS: Record<string, MockCustomer> = {
  '0000': {
    customer: 'Jeff Andrews',
    location: '17056 90 Avenue Northwest, Edmonton, Alberta T5T 1L6',
  },
};

export const CreateJobPostWidget = ({ quoteId, customerId }: Props) => {
  const [quoteTitle, setQuoteTitle] = useState('');
  const [quoteCustomerId, setQuoteCustomerId] = useState<string>();
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [lineItemsLoading, setLineItemsLoading] = useState(Boolean(quoteId));
  const [lineItemsError, setLineItemsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setQuoteTitle('');
    setQuoteCustomerId(undefined);
    setLineItems([]);
    setLineItemsError(null);
    setLineItemsLoading(Boolean(quoteId));

    if (!quoteId)
      return () => {
        active = false;
      };

    const loadQuoteData = async () => {
      try {
        const quote = await database.get<Quote>(TableNames.QUOTES).find(quoteId);
        const relatedLineItems = await quote.lineItems.fetch();
        let resolvedCustomerId = quote.customerId?.trim();

        if (!resolvedCustomerId && quote.requestId) {
          const [request] = await database
            .get<Request>(TableNames.REQUESTS)
            .query(Q.where('id', quote.requestId))
            .fetch();
          resolvedCustomerId = request?.customerId?.trim();
        }

        if (!active) return;
        setQuoteTitle(quote.title);
        setQuoteCustomerId(resolvedCustomerId || undefined);
        setLineItems(relatedLineItems);
      } catch (loadError: unknown) {
        if (!active) return;
        setLineItemsError(
          loadError instanceof Error ? loadError.message : 'Unable to load quote line items.',
        );
      } finally {
        if (active) setLineItemsLoading(false);
      }
    };

    void loadQuoteData();
    return () => {
      active = false;
    };
  }, [quoteId]);

  const explicitCustomerId = customerId?.trim();
  const resolvedCustomerId = explicitCustomerId || quoteCustomerId;
  const formCustomerId = resolvedCustomerId || (!quoteId ? '0000' : undefined);
  const mockCustomer = formCustomerId ? MOCK_CUSTOMERS[formCustomerId] : undefined;

  return (
    <View style={styles.container}>
      <CreatePostForm
        customerId={formCustomerId}
        customer={mockCustomer?.customer}
        location={mockCustomer?.location}
        customerPhone={mockCustomer?.customerPhone}
        latitude={mockCustomer?.latitude}
        longitude={mockCustomer?.longitude}
        quoteId={quoteId}
        initialTitle={quoteTitle}
        isQuoteFlow={Boolean(quoteId)}
        lineItems={lineItems}
        lineItemsLoading={lineItemsLoading}
        lineItemsError={lineItemsError}
        onClientPress={() =>
          Alert.alert('Client details', 'The client profile screen is not available yet.')
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F3F6',
  },
});
