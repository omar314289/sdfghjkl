# Data Manager - Storage & History Persistence

A Next.js application with persistent storage for Chrome extensions, featuring a popup interface to manage search defaults, job states, and download history.

## Features

- **Persistent Storage**: Wraps `chrome.storage.local` with automatic fallback to `localStorage` for Next.js development
- **Search Defaults**: Save and restore user preferences (search query, selected fields, download format)
- **Job State Persistence**: Tracks background job progress and timestamps
- **Download History**: Maintains metadata for generated files (name, format, size, creation date)
- **Debounced Writes**: Optimizes performance by debouncing storage write operations (500ms)
- **Automatic Reloading**: Form inputs initialize from storage on component mount

## Project Structure

```
src/
├── lib/
│   └── storage.ts          # Storage utility with chrome.storage fallback
├── hooks/
│   └── useStorage.ts       # React hooks for storage access
├── types/
│   └── storage.ts          # TypeScript types for storage data
└── components/
    └── Popup.tsx           # Popup UI component with storage integration
```

## Getting Started

### Installation

```bash
npm install
```

### Development

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
npm run build
```

### Lint

```bash
npm run lint
```

## Storage API

### `storage.set<K>(key, value)`

Store a value with automatic debouncing:

```typescript
storage.set('searchDefaults', {
  searchQuery: 'test',
  selectedFields: ['name', 'email'],
  downloadFormat: 'csv'
});
```

### `storage.get<K>(key)`

Retrieve a stored value:

```typescript
const defaults = await storage.get('searchDefaults');
```

### `storage.getAll()`

Retrieve all stored data:

```typescript
const allData = await storage.getAll();
```

### `storage.flush()`

Force immediate write of all pending debounced writes:

```typescript
await storage.flush();
```

### `storage.addFileToHistory(file)`

Add a file to download history:

```typescript
await storage.addFileToHistory({
  id: 'file-1',
  name: 'data.csv',
  format: 'csv',
  size: 1024,
  createdAt: Date.now()
});
```

## React Hooks

### `useStorage<K>(key, initialValue)`

Generic hook for storage access:

```typescript
const { value, setValue, isLoading, error } = useStorage('searchDefaults');
```

### `useSearchDefaults()`

Hook for managing search defaults:

```typescript
const { defaults, updateDefaults, isLoading, error } = useSearchDefaults();

updateDefaults({ searchQuery: 'new query' });
```

### `useJobState()`

Hook for managing job state:

```typescript
const { jobState, updateJobState } = useJobState();

updateJobState({ progress: 50, status: 'running' });
```

### `useFileHistory()`

Hook for managing download history:

```typescript
const { fileHistory, addFile, removeFile } = useFileHistory();

await addFile(fileMetadata);
removeFile(fileId);
```

## Data Types

### SearchDefaults

```typescript
interface SearchDefaults {
  searchQuery?: string;
  selectedFields?: string[];
  downloadFormat?: string;
}
```

### JobState

```typescript
interface JobState {
  jobId?: string;
  progress?: number;
  lastActionTimestamp?: number;
  status?: string;
}
```

### FileMetadata

```typescript
interface FileMetadata {
  id: string;
  name: string;
  format: string;
  size: number;
  createdAt: number;
}
```

## Storage Behavior

### In Chrome Extension

When running in a Chrome extension context, the utility uses `chrome.storage.local` for persistent storage:
- Synchronizes across all extension tabs
- Persists across browser sessions
- Larger storage quota (10MB)

### Fallback (Next.js Dev)

When `chrome.storage` is unavailable (Next.js dev environment), the utility falls back to `localStorage`:
- Session-scoped storage
- Smaller quota (~5-10MB)
- Useful for development and testing

## Error Handling

All storage operations include error handling:

```typescript
try {
  const value = await storage.get('searchDefaults');
} catch (error) {
  console.error('Storage error:', error);
}
```

## Performance Optimization

### Debouncing

Writes are automatically debounced (500ms delay) to prevent excessive storage access:

```typescript
storage.set('searchDefaults', value1);
storage.set('searchDefaults', value2);
// Only value2 is written to storage after 500ms
```

### Manual Flush

Force immediate write before app closure:

```typescript
useEffect(() => {
  const handleBeforeUnload = () => {
    storage.flush();
  };
  
  window.addEventListener('beforeunload', handleBeforeUnload);
  return () => window.removeEventListener('beforeunload', handleBeforeUnload);
}, []);
```

## Browser Support

- Chrome (with chrome.storage.local)
- Other modern browsers with localStorage support

## Testing

The implementation includes TypeScript tests. Storage operations are covered for:
- Basic read/write operations
- Debouncing behavior
- localStorage fallback
- File history management
- Storage clearing

## Environment

- Node.js 18+
- TypeScript 5+
- React 19+
- Next.js 16+
