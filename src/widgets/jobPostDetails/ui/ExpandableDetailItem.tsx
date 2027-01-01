import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ExpandableDetailItemProps } from '../type';

export function ExpandableDetailItem({
  label,
  value,
  collapsedLines = 2,
  showLabel = true,
}: ExpandableDetailItemProps) {
  const [isLong, setIsLong] = useState(false);
  const [isModalVisible, setIsModalVisible] = useState(false);

  useEffect(() => {
    setIsLong(false);
    setIsModalVisible(false);
  }, [collapsedLines, value]);

  return (
    <View style={styles.item}>
      {showLabel ? <Text style={styles.label}>{label}</Text> : null}
      <Text
        style={styles.measurement}
        onTextLayout={({ nativeEvent }) => {
          if (nativeEvent.lines.length > collapsedLines) {
            setIsLong(true);
          }
        }}
      >
        {value}
      </Text>
      <Text style={styles.value} numberOfLines={isLong ? collapsedLines : undefined}>
        {value}
      </Text>
      {isLong && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Show full ${label.toLowerCase()}`}
          onPress={() => setIsModalVisible(true)}
          style={({ pressed }) => [styles.moreButton, pressed && styles.moreButtonPressed]}
        >
          <Text style={styles.moreButtonText}>More</Text>
        </Pressable>
      )}

      <Modal
        animationType="fade"
        onRequestClose={() => setIsModalVisible(false)}
        transparent
        visible={isModalVisible}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalLabel}>{label}</Text>
              <Pressable
                accessibilityLabel="Close"
                accessibilityRole="button"
                onPress={() => setIsModalVisible(false)}
                style={styles.closeButton}
              >
                <Text style={styles.closeButtonText}>×</Text>
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.modalValue}>{value}</Text>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  item: {
    width: '100%',
    minHeight: 54,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E4E7E9',
    backgroundColor: '#FFFFFF',
    gap: 6,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '700',
    color: '#17211F',
  },
  value: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: '#667085',
  },
  measurement: {
    position: 'absolute',
    left: 18,
    right: 18,
    opacity: 0,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
  },
  moreButton: {
    alignSelf: 'flex-start',
    marginTop: 2,
    paddingVertical: 2,
  },
  moreButtonPressed: {
    opacity: 0.6,
  },
  moreButtonText: {
    color: '#718F12',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '800',
  },
  modalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    backgroundColor: 'rgba(23, 33, 31, 0.55)',
  },
  modalCard: {
    width: '100%',
    maxHeight: '80%',
    padding: 20,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  modalLabel: {
    flex: 1,
    color: '#71807C',
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '800',
    letterSpacing: 0.9,
    textTransform: 'uppercase',
  },
  closeButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 32,
    height: 32,
    marginLeft: 12,
    borderRadius: 16,
    backgroundColor: '#F3F4F5',
  },
  closeButtonText: {
    color: '#34433D',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: '400',
  },
  modalValue: {
    color: '#34433D',
    fontSize: 17,
    lineHeight: 25,
    fontWeight: '600',
  },
});
