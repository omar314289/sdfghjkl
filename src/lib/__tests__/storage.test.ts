import { storage } from '../storage';

describe('Storage Utility', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test('should save and retrieve search defaults', async () => {
    const defaults = {
      searchQuery: 'test',
      selectedFields: ['name', 'email'],
      downloadFormat: 'csv',
    };

    storage.set('searchDefaults', defaults);
    await storage.flush();

    const retrieved = await storage.get('searchDefaults');
    expect(retrieved).toEqual(defaults);
  });

  test('should save and retrieve job state', async () => {
    const jobState = {
      jobId: 'job-123',
      progress: 50,
      status: 'running',
      lastActionTimestamp: Date.now(),
    };

    storage.set('jobState', jobState);
    await storage.flush();

    const retrieved = await storage.get('jobState');
    expect(retrieved).toEqual(jobState);
  });

  test('should save and retrieve file history', async () => {
    const fileHistory = [
      {
        id: 'file-1',
        name: 'data.csv',
        format: 'csv',
        size: 1024,
        createdAt: Date.now(),
      },
    ];

    storage.set('fileHistory', fileHistory);
    await storage.flush();

    const retrieved = await storage.get('fileHistory');
    expect(retrieved).toEqual(fileHistory);
  });

  test('should add file to history', async () => {
    const file = {
      id: 'file-1',
      name: 'data.csv',
      format: 'csv',
      size: 1024,
      createdAt: Date.now(),
    };

    await storage.addFileToHistory(file);

    const retrieved = await storage.get('fileHistory');
    expect(Array.isArray(retrieved)).toBe(true);
    const fileArray = retrieved as typeof retrieved;
    expect(fileArray?.[0]?.id).toBe(file.id);
  });

  test('should debounce writes', async () => {
    const defaults1 = {
      searchQuery: 'test1',
      selectedFields: [],
      downloadFormat: 'csv',
    };
    const defaults2 = {
      searchQuery: 'test2',
      selectedFields: ['name'],
      downloadFormat: 'json',
    };

    storage.set('searchDefaults', defaults1);
    storage.set('searchDefaults', defaults2);
    
    await storage.flush();

    const retrieved = await storage.get('searchDefaults');
    expect(retrieved?.searchQuery).toBe('test2');
  });

  test('should handle localStorage fallback', async () => {
    const item = {
      searchQuery: 'test',
      selectedFields: ['email'],
      downloadFormat: 'xlsx',
    };

    localStorage.setItem('searchDefaults', JSON.stringify(item));

    const retrieved = await storage.get('searchDefaults');
    expect(retrieved?.searchQuery).toBe('test');
  });

  test('should clear all storage', async () => {
    const defaults = {
      searchQuery: 'test',
      selectedFields: [],
      downloadFormat: 'csv',
    };

    storage.set('searchDefaults', defaults);
    await storage.flush();

    await storage.clear();

    const retrieved = await storage.get('searchDefaults');
    expect(retrieved).toBeUndefined();
  });
});
