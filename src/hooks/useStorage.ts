import { useState, useEffect, useCallback } from 'react';
import { storage } from '@/src/lib/storage';
import { SearchDefaults, JobState, FileMetadata, StorageData } from '@/src/types/storage';

type StorageKey = keyof StorageData;

/**
 * Hook to use storage values in components
 * Automatically reloads values on mount and updates when storage changes
 */
export function useStorage<K extends StorageKey>(
  key: K,
  initialValue?: StorageData[K]
) {
  const [value, setValue] = useState<StorageData[K] | undefined>(initialValue);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  // Load initial value
  useEffect(() => {
    const loadValue = async () => {
      try {
        const storedValue = await storage.get(key);
        setValue(storedValue ?? initialValue);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      } finally {
        setIsLoading(false);
      }
    };

    loadValue();
  }, [key, initialValue]);

  // Update storage when value changes
  const updateValue = useCallback(
    (newValue: StorageData[K]) => {
      setValue(newValue);
      storage.set(key, newValue);
    },
    [key]
  );

  return { value, setValue: updateValue, isLoading, error };
}

/**
 * Hook to use search defaults
 */
export function useSearchDefaults() {
  const { value, setValue, isLoading, error } = useStorage<'searchDefaults'>(
    'searchDefaults',
    { searchQuery: '', selectedFields: [], downloadFormat: 'csv' }
  );

  const updateDefaults = useCallback(
    (updates: Partial<SearchDefaults>) => {
      const merged = { ...value, ...updates };
      setValue(merged as SearchDefaults);
    },
    [value, setValue]
  );

  return {
    defaults: (value as SearchDefaults | undefined) || { searchQuery: '', selectedFields: [], downloadFormat: 'csv' },
    updateDefaults,
    isLoading,
    error,
  };
}

/**
 * Hook to use job state
 */
export function useJobState() {
  const { value, setValue, isLoading, error } = useStorage<'jobState'>(
    'jobState',
    { jobId: '', progress: 0, lastActionTimestamp: 0, status: '' }
  );

  const updateJobState = useCallback(
    (updates: Partial<JobState>) => {
      const merged = { ...value, ...updates };
      setValue(merged as JobState);
    },
    [value, setValue]
  );

  return {
    jobState: (value as JobState | undefined) || { jobId: '', progress: 0, lastActionTimestamp: 0, status: '' },
    updateJobState,
    isLoading,
    error,
  };
}

/**
 * Hook to use file history
 */
export function useFileHistory() {
  const { value, setValue, isLoading, error } = useStorage<'fileHistory'>(
    'fileHistory',
    []
  );

  const addFile = useCallback(
    async (file: FileMetadata) => {
      const history = (value as FileMetadata[] | undefined) || [];
      const updated = [file, ...history].slice(0, 50);
      setValue(updated as FileMetadata[]);
    },
    [value, setValue]
  );

  const removeFile = useCallback(
    (fileId: string) => {
      const history = (value as FileMetadata[] | undefined) || [];
      const updated = history.filter((f) => f.id !== fileId);
      setValue(updated as FileMetadata[]);
    },
    [value, setValue]
  );

  return {
    fileHistory: (value as FileMetadata[] | undefined) || [],
    addFile,
    removeFile,
    isLoading,
    error,
  };
}
