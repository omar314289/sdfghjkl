import * as XLSX from 'xlsx';

export type ExportFormat = 'csv' | 'json' | 'excel';

export interface ExportRecord {
  [key: string]: unknown;
}

export interface ExportOptions {
  filename?: string;
  sheetName?: string;
  selectedFields?: string[];
}

export interface ExportTask {
  id: string;
  filename: string;
  format: ExportFormat;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  error?: string;
  progress?: number;
  createdAt: number;
  completedAt?: number;
}

export interface DownloadManager {
  tasks: Map<string, ExportTask>;
  addTask(task: ExportTask): void;
  updateTaskStatus(id: string, status: ExportTask['status'], error?: string): void;
  removeTask(id: string): void;
  getTasks(): ExportTask[];
}

/**
 * Create a CSV string from records
 */
export function createCSV(records: ExportRecord[], selectedFields?: string[]): string {
  if (records.length === 0) {
    return '';
  }

  // Determine headers
  const allKeys = new Set<string>();
  records.forEach((record) => {
    Object.keys(record).forEach((key) => {
      allKeys.add(key);
    });
  });

  const headers = selectedFields && selectedFields.length > 0
    ? selectedFields.filter((field) => allKeys.has(field))
    : Array.from(allKeys);

  if (headers.length === 0) {
    return '';
  }

  // Create CSV lines
  const lines: string[] = [];

  // Add header
  lines.push(headers.map((header) => escapeCSV(String(header))).join(','));

  // Add data rows
  records.forEach((record) => {
    const row = headers.map((header) => {
      const value = record[header];
      return escapeCSV(String(value ?? ''));
    });
    lines.push(row.join(','));
  });

  return lines.join('\n');
}

/**
 * Escape CSV values (handle quotes and commas)
 */
function escapeCSV(value: string): string {
  if (value.includes(',') || value.includes('"') || value.includes('\n')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Create a JSON string from records
 */
export function createJSON(records: ExportRecord[], selectedFields?: string[]): string {
  if (selectedFields && selectedFields.length > 0) {
    const filteredRecords = records.map((record) => {
      const filtered: ExportRecord = {};
      selectedFields.forEach((field) => {
        if (field in record) {
          filtered[field] = record[field];
        }
      });
      return filtered;
    });
    return JSON.stringify(filteredRecords, null, 2);
  }
  return JSON.stringify(records, null, 2);
}

/**
 * Create an Excel workbook from records
 */
export function createExcel(
  records: ExportRecord[],
  selectedFields?: string[],
  sheetName: string = 'Sheet1'
): Uint8Array {
  if (records.length === 0) {
    const ws = XLSX.utils.aoa_to_sheet([['No data']]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
  }

  // Determine headers
  const allKeys = new Set<string>();
  records.forEach((record) => {
    Object.keys(record).forEach((key) => {
      allKeys.add(key);
    });
  });

  const headers = selectedFields && selectedFields.length > 0
    ? selectedFields.filter((field) => allKeys.has(field))
    : Array.from(allKeys);

  // Create array of arrays
  const data: unknown[][] = [headers];
  records.forEach((record) => {
    const row = headers.map((header) => record[header] ?? '');
    data.push(row);
  });

  // Create worksheet and workbook
  const ws = XLSX.utils.aoa_to_sheet(data);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);

  // Return as buffer
  return XLSX.write(wb, { bookType: 'xlsx', type: 'array' }) as Uint8Array;
}

/**
 * Trigger a browser download using URL.createObjectURL
 */
export function downloadFile(
  content: string | Uint8Array,
  filename: string,
  mimeType: string = 'application/octet-stream'
): void {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const blob = new Blob([content as any], { type: mimeType });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Download failed:', error);
    throw new Error(`Failed to download ${filename}`);
  }
}

/**
 * Trigger download using chrome.downloads API if available
 */
export async function downloadFileWithChrome(
  content: string | Uint8Array,
  filename: string,
  mimeType: string = 'application/octet-stream'
): Promise<void> {
  // Check if chrome.downloads API is available
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const chrome = (globalThis as any).chrome;
  if (typeof chrome !== 'undefined' && chrome.downloads) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const blob = new Blob([content as any], { type: mimeType });
      const url = URL.createObjectURL(blob);
      
      return new Promise((resolve, reject) => {
        chrome.downloads.download(
          {
            url,
            filename,
            saveAs: false,
          },
          (downloadId?: number) => {
            if (downloadId === undefined) {
              reject(new Error('Download failed'));
            } else {
              // Revoke the URL after a delay to ensure download starts
              setTimeout(() => URL.revokeObjectURL(url), 1000);
              resolve();
            }
          }
        );
      });
    } catch (error) {
      console.error('Chrome download failed, falling back to URL.createObjectURL:', error);
      downloadFile(content, filename, mimeType);
    }
  } else {
    // Fallback to URL.createObjectURL
    downloadFile(content, filename, mimeType);
  }
}

/**
 * Export records to a specific format
 */
export function exportRecords(
  records: ExportRecord[],
  format: ExportFormat,
  options: ExportOptions = {}
): string | Uint8Array {
  const { sheetName = 'Sheet1', selectedFields } = options;

  switch (format) {
    case 'csv':
      return createCSV(records, selectedFields);
    case 'json':
      return createJSON(records, selectedFields);
    case 'excel':
      return createExcel(records, selectedFields, sheetName);
    default:
      throw new Error(`Unsupported format: ${format}`);
  }
}

/**
 * Generate filename with timestamp
 */
export function generateFilename(basename: string, format: ExportFormat): string {
  const timestamp = new Date().toISOString().split('T')[0];
  const extension = format === 'excel' ? 'xlsx' : format;
  return `${basename}_${timestamp}.${extension}`;
}

/**
 * Create a download manager instance
 */
export function createDownloadManager(): DownloadManager {
  const tasks = new Map<string, ExportTask>();

  return {
    tasks,
    addTask(task: ExportTask) {
      tasks.set(task.id, task);
    },
    updateTaskStatus(id: string, status: ExportTask['status'], error?: string) {
      const task = tasks.get(id);
      if (task) {
        task.status = status;
        if (error) {
          task.error = error;
        }
        if (status === 'completed' || status === 'failed') {
          task.completedAt = Date.now();
        }
      }
    },
    removeTask(id: string) {
      tasks.delete(id);
    },
    getTasks(): ExportTask[] {
      return Array.from(tasks.values());
    },
  };
}

/**
 * Generate unique ID for tasks
 */
export function generateTaskId(): string {
  return `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
