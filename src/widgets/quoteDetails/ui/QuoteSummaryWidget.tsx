import { formatMinorUnitAmount } from '@/entities/quote';
import type { LineItem } from '@/shared/db';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

type SummaryLineItem = Pick<LineItem, 'id' | 'name' | 'quantity' | 'unitPrice'>;

type Props = {
  discount: number;
  total: number;
  discountPercent?: number;
  tax: number;
  requiredDeposit: number;
  lineItems: SummaryLineItem[];
};

function formatCurrency(value: number) {
  return `$${formatMinorUnitAmount(value)}`;
}

export function QuoteSummaryWidget({
  discount,
  total,
  discountPercent,
  tax,
  requiredDeposit,
  lineItems,
}: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Line items</Text>
      {lineItems.length === 0 ? (
        <Text style={styles.empty}>No line items.</Text>
      ) : (
        lineItems.map((item) => (
          <View key={item.id} style={styles.lineItem}>
            <View style={styles.lineItemDetails}>
              <Text style={styles.itemName}>{item.name}</Text>
              <Text style={styles.itemQuantity}>Qty {item.quantity}</Text>
            </View>
            <Text style={styles.value}>{formatCurrency(item.unitPrice)}</Text>
          </View>
        ))
      )}
      <Text style={styles.heading}>Quote summary</Text>
      <View style={styles.amountRow}>
        <Text style={styles.label}>
          Discount{discountPercent === undefined ? '' : ` (${discountPercent}%)`}
        </Text>
        <Text style={styles.value}>{formatCurrency(discount)}</Text>
      </View>
      <View style={styles.amountRow}>
        <Text style={styles.label}>Tax</Text>
        <Text style={styles.value}>{formatCurrency(tax)}</Text>
      </View>
      <View style={styles.amountRow}>
        <Text style={styles.label}>Required deposit</Text>
        <Text style={styles.value}>{formatCurrency(requiredDeposit)}</Text>
      </View>
      <View style={[styles.amountRow, styles.totalRow]}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalValue}>{formatCurrency(total)}</Text>
      </View>

      <View style={styles.divider} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, backgroundColor: '#FFFFFF', gap: 12 },
  heading: { color: '#17211F', fontSize: 15, fontWeight: '700' },
  amountRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  label: { color: '#667085', fontSize: 20 },
  value: { color: '#34433D', fontSize: 20, fontWeight: '600' },
  totalRow: {
    marginTop: 2,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E4E7E9',
  },
  totalLabel: { color: '#17211F', fontSize: 22, fontWeight: '700' },
  totalValue: { color: '#17211F', fontSize: 17, fontWeight: '800' },
  divider: { height: 1, marginVertical: 4, backgroundColor: '#ECEEEF' },
  lineItem: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  lineItemDetails: { flex: 1, gap: 3 },
  itemName: { color: '#34433D', fontSize: 15, fontWeight: '600' },
  itemQuantity: { color: '#77818A', fontSize: 13 },
  empty: { color: '#77818A', fontSize: 14 },
});
