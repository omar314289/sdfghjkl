'use client';

import { useEffect, useState, useCallback } from 'react';
import { useSearchDefaults, useJobState, useFileHistory } from '@/src/hooks/useStorage';
import { storage } from '@/src/lib/storage';
import { FileMetadata } from '@/src/types/storage';

export default function Popup() {
  const { defaults, updateDefaults, isLoading: defaultsLoading } = useSearchDefaults();
  const { jobState, updateJobState, isLoading: jobLoading } = useJobState();
  const { fileHistory, addFile, removeFile, isLoading: historyLoading } = useFileHistory();
  
  const [activeTab, setActiveTab] = useState<'search' | 'downloads'>('search');
  const [newFileName, setNewFileName] = useState('');
  const [newFileFormat, setNewFileFormat] = useState('csv');
  const [newFileSize, setNewFileSize] = useState('0');

  const isLoading = defaultsLoading || jobLoading || historyLoading;

  // Handle search form changes
  const handleSearchQueryChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      updateDefaults({ searchQuery: e.target.value });
    },
    [updateDefaults]
  );

  const handleDownloadFormatChange = useCallback(
    (e: React.ChangeEvent<HTMLSelectElement>) => {
      updateDefaults({ downloadFormat: e.target.value });
    },
    [updateDefaults]
  );

  const handleFieldsChange = useCallback(
    (field: string, checked: boolean) => {
      const current = defaults.selectedFields || [];
      const updated = checked
        ? [...current, field]
        : current.filter((f) => f !== field);
      updateDefaults({ selectedFields: updated });
    },
    [defaults.selectedFields, updateDefaults]
  );

  // Handle job simulation
  const startJob = useCallback(() => {
    const jobId = `job-${Date.now()}`;
    updateJobState({
      jobId,
      progress: 0,
      status: 'running',
      lastActionTimestamp: Date.now(),
    });

    // Simulate progress updates
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.random() * 30;
      if (progress >= 100) {
        progress = 100;
        updateJobState({
          progress: 100,
          status: 'completed',
          lastActionTimestamp: Date.now(),
        });
        clearInterval(interval);
      } else {
        updateJobState({
          progress: Math.floor(progress),
          lastActionTimestamp: Date.now(),
        });
      }
    }, 500);
  }, [updateJobState]);

  // Handle adding a file to history
  const handleAddFile = useCallback(async () => {
    if (newFileName.trim()) {
      const file: FileMetadata = {
        id: `file-${Date.now()}`,
        name: newFileName,
        format: newFileFormat,
        size: parseInt(newFileSize) || 0,
        createdAt: Date.now(),
      };
      await addFile(file);
      setNewFileName('');
      setNewFileSize('0');
    }
  }, [newFileName, newFileFormat, newFileSize, addFile]);

  // Handle removing file from history
  const handleRemoveFile = useCallback(
    (fileId: string) => {
      removeFile(fileId);
    },
    [removeFile]
  );

  // Flush pending writes before closing
  useEffect(() => {
    const handleBeforeUnload = () => {
      storage.flush();
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, []);

  if (isLoading) {
    return (
      <div className="w-96 p-6 bg-white dark:bg-gray-900 text-center">
        <p className="text-gray-600 dark:text-gray-300">Loading...</p>
      </div>
    );
  }

  return (
    <div className="w-96 bg-white dark:bg-gray-900 text-black dark:text-white shadow-lg">
      {/* Header */}
      <div className="bg-blue-600 text-white p-4">
        <h1 className="text-lg font-bold">Data Manager</h1>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-300 dark:border-gray-700">
        <button
          className={`flex-1 py-3 text-center font-medium ${
            activeTab === 'search'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
          }`}
          onClick={() => setActiveTab('search')}
        >
          Search
        </button>
        <button
          className={`flex-1 py-3 text-center font-medium ${
            activeTab === 'downloads'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 dark:text-gray-400 hover:text-black dark:hover:text-white'
          }`}
          onClick={() => setActiveTab('downloads')}
        >
          Downloads
        </button>
      </div>

      {/* Content */}
      <div className="p-4 max-h-96 overflow-y-auto">
        {activeTab === 'search' ? (
          <div className="space-y-4">
            {/* Search Query */}
            <div>
              <label className="block text-sm font-medium mb-1">Search Query</label>
              <input
                type="text"
                value={defaults.searchQuery || ''}
                onChange={handleSearchQueryChange}
                placeholder="Enter search query..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white"
              />
            </div>

            {/* Download Format */}
            <div>
              <label className="block text-sm font-medium mb-1">Format</label>
              <select
                value={defaults.downloadFormat || 'csv'}
                onChange={handleDownloadFormatChange}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="xlsx">Excel</option>
              </select>
            </div>

            {/* Data Fields */}
            <div>
              <label className="block text-sm font-medium mb-2">Data Fields</label>
              <div className="space-y-2">
                {['name', 'email', 'phone', 'address'].map((field) => (
                  <label key={field} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={(defaults.selectedFields || []).includes(field)}
                      onChange={(e) => handleFieldsChange(field, e.target.checked)}
                      className="mr-2"
                    />
                    <span className="text-sm">{field}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* Job Status */}
            <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-md">
              <h3 className="text-sm font-medium mb-2">Job Status</h3>
              <div className="text-xs space-y-1 text-gray-600 dark:text-gray-400">
                <p>ID: {jobState.jobId || 'None'}</p>
                <p>Progress: {jobState.progress || 0}%</p>
                <p>Status: {jobState.status || 'idle'}</p>
                <p>
                  Last Action:{' '}
                  {jobState.lastActionTimestamp
                    ? new Date(jobState.lastActionTimestamp).toLocaleTimeString()
                    : 'Never'}
                </p>
              </div>
              <button
                onClick={startJob}
                disabled={jobState.status === 'running'}
                className="w-full mt-2 px-3 py-2 bg-blue-600 text-white rounded-md text-sm font-medium disabled:bg-gray-400 hover:bg-blue-700"
              >
                {jobState.status === 'running' ? 'Running...' : 'Start Job'}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Add File to History */}
            <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-md space-y-2">
              <input
                type="text"
                value={newFileName}
                onChange={(e) => setNewFileName(e.target.value)}
                placeholder="File name..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white text-sm"
              />
              <select
                value={newFileFormat}
                onChange={(e) => setNewFileFormat(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white text-sm"
              >
                <option value="csv">CSV</option>
                <option value="json">JSON</option>
                <option value="xlsx">Excel</option>
              </select>
              <input
                type="number"
                value={newFileSize}
                onChange={(e) => setNewFileSize(e.target.value)}
                placeholder="Size (bytes)..."
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-700 rounded-md bg-white dark:bg-gray-800 text-black dark:text-white text-sm"
              />
              <button
                onClick={handleAddFile}
                className="w-full px-3 py-2 bg-green-600 text-white rounded-md text-sm font-medium hover:bg-green-700"
              >
                Add File
              </button>
            </div>

            {/* File History */}
            <div>
              <h3 className="text-sm font-medium mb-2">Download History</h3>
              {fileHistory.length === 0 ? (
                <p className="text-xs text-gray-600 dark:text-gray-400">No files yet</p>
              ) : (
                <div className="space-y-2">
                  {fileHistory.map((file) => (
                    <div
                      key={file.id}
                      className="bg-gray-100 dark:bg-gray-800 p-2 rounded-md flex items-center justify-between"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate">{file.name}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">
                          {file.format.toUpperCase()} • {(file.size / 1024).toFixed(1)} KB •{' '}
                          {new Date(file.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <button
                        onClick={() => handleRemoveFile(file.id)}
                        className="ml-2 px-2 py-1 bg-red-600 text-white rounded text-xs font-medium hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="border-t border-gray-300 dark:border-gray-700 p-4 text-center text-xs text-gray-600 dark:text-gray-400">
        Data is automatically saved to browser storage
      </div>
    </div>
  );
}
