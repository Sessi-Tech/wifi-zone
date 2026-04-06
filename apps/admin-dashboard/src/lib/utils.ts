import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

/** Utility for merging tailwind classes safely */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Check if an error from oRPC has the expected validation issues format */
export function hasCodeAndCauseWithIssues(error: any): error is { code: string; cause: { issues: any[] } } {
  return (
    error &&
    typeof error === 'object' &&
    'code' in error &&
    'cause' in error &&
    error.cause &&
    typeof error.cause === 'object' &&
    'issues' in error.cause &&
    Array.isArray(error.cause.issues)
  );
}
