import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { AuthNotificationPayload } from '../shared/authNotifications';

interface ShowNotificationOptions {
  onAction?: () => void;
  onClose?: () => void;
}

interface NotificationContextType {
  notification: AuthNotificationPayload | null;
  showNotification: (payload: AuthNotificationPayload, options?: ShowNotificationOptions) => void;
  dismissNotification: () => void;
  triggerAction: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [notification, setNotification] = useState<AuthNotificationPayload | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onActionRef = useRef<(() => void) | undefined>(undefined);
  const onCloseRef = useRef<(() => void) | undefined>(undefined);

  const clearExistingTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const dismissNotification = useCallback(() => {
    clearExistingTimer();
    setNotification(null);
    const onClose = onCloseRef.current;
    onActionRef.current = undefined;
    onCloseRef.current = undefined;
    if (onClose) onClose();
  }, [clearExistingTimer]);

  const triggerAction = useCallback(() => {
    clearExistingTimer();
    setNotification(null);
    const onAction = onActionRef.current;
    onActionRef.current = undefined;
    onCloseRef.current = undefined;
    if (onAction) onAction();
  }, [clearExistingTimer]);

  const showNotification = useCallback(
    (payload: AuthNotificationPayload, options?: ShowNotificationOptions) => {
      clearExistingTimer();
      onActionRef.current = options?.onAction;
      onCloseRef.current = options?.onClose;
      setNotification(payload);

      if (payload.durationMs > 0) {
        timerRef.current = setTimeout(() => {
          setNotification(null);
          const onClose = onCloseRef.current;
          onActionRef.current = undefined;
          onCloseRef.current = undefined;
          if (onClose) onClose();
        }, payload.durationMs);
      }
    },
    [clearExistingTimer]
  );

  useEffect(() => {
    return () => clearExistingTimer();
  }, [clearExistingTimer]);

  return (
    <NotificationContext.Provider
      value={{
        notification,
        showNotification,
        dismissNotification,
        triggerAction,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotification = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotification must be used within a NotificationProvider');
  }
  return context;
};
