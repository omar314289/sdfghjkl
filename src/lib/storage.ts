import { StorageData, SearchDefaults, JobState, FileMetadata } from '@/src/types/storage';

type StorageKey = keyof StorageData;

interface ChromeStorage {
  local: {
    get: (keys: string[] | null, callback: (result: Record<string, unknown>) => void) => void;
    set: (items: Record<string, unknown>, callback?: () => void) => void;
    clear: (callback?: () => void) => void;
  };
}

interface ChromeRuntime {
  lastError?: Error;
}

interface ChromeAPI {
  storage: ChromeStorage;
  runtime: ChromeRuntime;
}

interface WindowWithChrome extends Window {
  chrome?: ChromeAPI;
}

interface DebouncedWrite {
  timeoutId: NodeJS.Timeout | number;
  data: Partial<StorageData>;
}

class Storage {
  private debouncedWrites: Map<StorageKey, DebouncedWrite> = new Map();
  private debounceDelay = 500; // milliseconds

  /**
   * Check if chrome.storage is available (running in Chrome extension)
   */
  private isChromeStorageAvailable(): boolean {
    if (typeof window === 'undefined') return false;
    const windowWithChrome = window as WindowWithChrome;
    return !!(
      windowWithChrome.chrome?.storage?.local &&
      windowWithChrome.chrome.runtime
    );
  }

  /**
   * Get value from storage with fallback
   */
  async get<K extends StorageKey>(key: K): Promise<StorageData[K] | undefined> {
    try {
      if (this.isChromeStorageAvailable()) {
        return new Promise((resolve, reject) => {
          const windowWithChrome = window as WindowWithChrome;
          const chromeStorage = windowWithChrome.chrome?.storage.local;
          
          if (!chromeStorage) {
            reject(new Error('Chrome storage not available'));
            return;
          }

          chromeStorage.get([key], (result: Record<string, unknown>) => {
            const chromeRuntime = windowWithChrome.chrome?.runtime;
            if (chromeRuntime?.lastError) {
              reject(chromeRuntime.lastError);
            } else {
              resolve((result[key] as StorageData[K]) || undefined);
            }
          });
        });
      } else {
        // Fallback to localStorage
        const value = localStorage.getItem(key);
        return value ? JSON.parse(value) as StorageData[K] : undefined;
      }
    } catch (error) {
      console.error(`Error reading from storage (${key}):`, error);
      return undefined;
    }
  }

  /**
   * Get all values from storage
   */
  async getAll(): Promise<Partial<StorageData>> {
    try {
      if (this.isChromeStorageAvailable()) {
        return new Promise((resolve, reject) => {
          const windowWithChrome = window as WindowWithChrome;
          const chromeStorage = windowWithChrome.chrome?.storage.local;
          
          if (!chromeStorage) {
            reject(new Error('Chrome storage not available'));
            return;
          }

          chromeStorage.get(null, (result: Record<string, unknown>) => {
            const chromeRuntime = windowWithChrome.chrome?.runtime;
            if (chromeRuntime?.lastError) {
              reject(chromeRuntime.lastError);
            } else {
              resolve(result as Partial<StorageData>);
            }
          });
        });
      } else {
        // Fallback to localStorage
        const result: Partial<StorageData> = {};
        const keys: StorageKey[] = ['searchDefaults', 'jobState', 'fileHistory'];
        
        for (const key of keys) {
          const value = localStorage.getItem(key);
          if (value) {
            (result as Record<string, unknown>)[key] = JSON.parse(value);
          }
        }
        return result;
      }
    } catch (error) {
      console.error('Error reading all values from storage:', error);
      return {};
    }
  }

  /**
   * Set value in storage with debouncing for write operations
   */
  set<K extends StorageKey>(key: K, value: StorageData[K]): void {
    // Cancel previous debounced write if exists
    const existing = this.debouncedWrites.get(key);
    if (existing) {
      clearTimeout(existing.timeoutId as NodeJS.Timeout);
    }

    // Schedule new debounced write
    const timeoutId = setTimeout(() => {
      this.writeToStorage(key, value);
      this.debouncedWrites.delete(key);
    }, this.debounceDelay);

    this.debouncedWrites.set(key, { 
      timeoutId, 
      data: { [key]: value } as Partial<StorageData> 
    });
  }

  /**
   * Force immediate write to storage (flushes any pending debounced writes)
   */
  async flush(): Promise<void> {
    const promises: Promise<void>[] = [];
    
    for (const [key, { timeoutId }] of this.debouncedWrites) {
      clearTimeout(timeoutId as NodeJS.Timeout);
      const data = (this.debouncedWrites.get(key)?.data as Record<string, unknown>)?.[key];
      if (data) {
        promises.push(this.writeToStorage(key, data as StorageData[typeof key]));
      }
    }

    this.debouncedWrites.clear();
    await Promise.all(promises);
  }

  /**
   * Internal method to write to storage
   */
  private async writeToStorage<K extends StorageKey>(
    key: K,
    value: StorageData[K]
  ): Promise<void> {
    try {
      if (this.isChromeStorageAvailable()) {
        return new Promise((resolve, reject) => {
          const windowWithChrome = window as WindowWithChrome;
          const chromeStorage = windowWithChrome.chrome?.storage.local;
          
          if (!chromeStorage) {
            reject(new Error('Chrome storage not available'));
            return;
          }

          chromeStorage.set({ [key]: value }, () => {
            const chromeRuntime = windowWithChrome.chrome?.runtime;
            if (chromeRuntime?.lastError) {
              reject(chromeRuntime.lastError);
            } else {
              resolve();
            }
          });
        });
      } else {
        // Fallback to localStorage
        localStorage.setItem(key, JSON.stringify(value));
      }
    } catch (error) {
      console.error(`Error writing to storage (${key}):`, error);
    }
  }

  /**
   * Clear all storage
   */
  async clear(): Promise<void> {
    // Cancel all debounced writes
    for (const { timeoutId } of this.debouncedWrites.values()) {
      clearTimeout(timeoutId as NodeJS.Timeout);
    }
    this.debouncedWrites.clear();

    try {
      if (this.isChromeStorageAvailable()) {
        return new Promise((resolve, reject) => {
          const windowWithChrome = window as WindowWithChrome;
          const chromeStorage = windowWithChrome.chrome?.storage.local;
          
          if (!chromeStorage) {
            reject(new Error('Chrome storage not available'));
            return;
          }

          chromeStorage.clear(() => {
            const chromeRuntime = windowWithChrome.chrome?.runtime;
            if (chromeRuntime?.lastError) {
              reject(chromeRuntime.lastError);
            } else {
              resolve();
            }
          });
        });
      } else {
        localStorage.clear();
      }
    } catch (error) {
      console.error('Error clearing storage:', error);
    }
  }

  /**
   * Update search defaults
   */
  updateSearchDefaults(updates: Partial<SearchDefaults>): void {
    const currentKey: StorageKey = 'searchDefaults';
    this.get(currentKey).then((current) => {
      const merged = { ...current, ...updates };
      this.set(currentKey, merged as SearchDefaults);
    });
  }

  /**
   * Update job state
   */
  updateJobState(updates: Partial<JobState>): void {
    const currentKey: StorageKey = 'jobState';
    this.get(currentKey).then((current) => {
      const merged = { ...current, ...updates };
      this.set(currentKey, merged as JobState);
    });
  }

  /**
   * Add file to history
   */
  async addFileToHistory(file: FileMetadata): Promise<void> {
    const currentKey: StorageKey = 'fileHistory';
    const current = (await this.get(currentKey)) || [];
    const updated = [file, ...(current as FileMetadata[])].slice(0, 50);
    this.set(currentKey, updated as FileMetadata[]);
  }

  /**
   * Remove file from history
   */
  async removeFileFromHistory(fileId: string): Promise<void> {
    const currentKey: StorageKey = 'fileHistory';
    const current = (await this.get(currentKey)) || [];
    const updated = (current as FileMetadata[]).filter((f) => f.id !== fileId);
    this.set(currentKey, updated as FileMetadata[]);
  }

  /**
   * Get file history
   */
  async getFileHistory(): Promise<FileMetadata[]> {
    const history = await this.get('fileHistory');
    return (history as FileMetadata[]) || [];
  }
}

// Export singleton instance
export const storage = new Storage();
