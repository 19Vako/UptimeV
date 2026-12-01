import React, { forwardRef, useImperativeHandle, useRef } from 'react';
import { StyleSheet } from 'react-native';
import SignatureCanvas, { type SignatureViewRef } from 'react-native-signature-canvas';

export type SignaturePadHandle = {
  clear: () => void;
  read: () => Promise<string>;
};
type Props = {
  onSignatureChange: (hasSignature: boolean) => void;
  onError: (error: Error) => void;
};
type PendingRead = { resolve: (signature: string) => void; reject: (error: Error) => void };

export const SignaturePad = forwardRef<SignaturePadHandle, Props>(function SignaturePad(
  { onSignatureChange, onError },
  forwardedRef,
) {
  const canvasRef = useRef<SignatureViewRef>(null);
  const pendingRead = useRef<PendingRead | null>(null);

  useImperativeHandle(
    forwardedRef,
    () => ({
      clear: () => canvasRef.current?.clearSignature(),
      read: () =>
        new Promise<string>((resolve, reject) => {
          if (!canvasRef.current) {
            reject(new Error('Signature pad is not ready.'));
            return;
          }
          if (pendingRead.current) {
            reject(new Error('A signature read is already in progress.'));
            return;
          }
          pendingRead.current = { resolve, reject };
          canvasRef.current.readSignature();
        }),
    }),
    [],
  );

  const handleSignature = (signature: string) => {
    const currentRead = pendingRead.current;
    if (!currentRead) return;
    pendingRead.current = null;
    currentRead.resolve(signature);
  };

  const handleEmpty = () => {
    onSignatureChange(false);
    const currentRead = pendingRead.current;
    if (!currentRead) return;
    pendingRead.current = null;
    currentRead.reject(new Error('Draw a signature before confirming.'));
  };

  const handleError = (error: Error) => {
    onError(error);
    const currentRead = pendingRead.current;
    if (!currentRead) return;
    pendingRead.current = null;
    currentRead.reject(error);
  };

  return (
    <SignatureCanvas
      ref={canvasRef}
      imageType="image/png"
      style={styles.canvas}
      penColor="#17211F"
      webviewContainerStyle={{ backgroundColor: '#FFFFFF' }}
      backgroundColor="#FFFFFF"
      onBegin={() => onSignatureChange(true)}
      onClear={() => onSignatureChange(false)}
      onEmpty={handleEmpty}
      onError={handleError}
      onOK={handleSignature}
    />
  );
});

const styles = StyleSheet.create({
  canvas: {
    position: 'relative',
    backgroundColor: '#FFFFFF',
    borderWidth: 0,
  },
});
