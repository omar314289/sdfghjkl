export interface SearchDefaults {
  searchQuery?: string;
  selectedFields?: string[];
  downloadFormat?: string;
}

export interface JobState {
  jobId?: string;
  progress?: number;
  lastActionTimestamp?: number;
  status?: string;
}

export interface FileMetadata {
  id: string;
  name: string;
  format: string;
  size: number;
  createdAt: number;
}

export interface StorageData {
  searchDefaults: SearchDefaults;
  jobState: JobState;
  fileHistory: FileMetadata[];
}
