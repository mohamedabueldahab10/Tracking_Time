import { onlineManager } from '@tanstack/react-query';
import { useSyncExternalStore } from 'react';

const isOnline = () => onlineManager.isOnline();

export const useOnline = () => useSyncExternalStore(onlineManager.subscribe, isOnline);
