export * from './components/Button';
export * from './components/Card';
export * from './components/Skeleton';
export * from './components/Modal';
export * from './components/alert';
export * from './components/badge';
export * from './components/checkbox';
export * from './components/dialog';
export * from './components/dropdown-menu';
export * from './components/input';
export * from './components/label';
export * from './components/select';
export * from './components/sonner';
export * from './components/table';

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export { clsx, type ClassValue } from 'clsx';
export { twMerge } from 'tailwind-merge';
