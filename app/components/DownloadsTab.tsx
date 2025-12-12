'use client';

import { useState, useEffect } from 'react';
import {
  ExportFormat,
  ExportRecord,
  ExportTask,
  createDownloadManager,
  downloadFileWithChrome,
  exportRecords,
  generateFilename,
  generateTaskId,
} from '@/app/lib/exporters';

interface ExportSettings {
  formats: ExportFormat[];
  selectedFields: string[];
  groupBy?: string;
}

export function DownloadsTab() {
  const [records, setRecords] = useState<ExportRecord[]>([]);
  const [tasks, setTasks] = useState<ExportTask[]>([]);
  const [selectedFormats, setSelectedFormats] = useState<ExportFormat[]>(['excel']);
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [availableFields, setAvailableFields] = useState<string[]>([]);
  const [downloadManager] = useState(
    () => createDownloadManager()
  );

  useEffect(() => {
    const storedRecords = localStorage.getItem('exportRecords');
    if (storedRecords) {
      try {
        const parsed = JSON.parse(storedRecords);
        setRecords(Array.isArray(parsed) ? parsed : []);
      } catch (error) {
        console.error('Failed to parse stored records:', error);
      }
    }

    const storedSettings = localStorage.getItem('exportSettings');
    if (storedSettings) {
      try {
        const settings = JSON.parse(storedSettings) as ExportSettings;
        setSelectedFormats(settings.formats || ['excel']);
        setSelectedFields(settings.selectedFields || []);
      } catch (error) {
        console.error('Failed to parse export settings:', error);
      }
    }
  }, []);

  useEffect(() => {
    if (records.length > 0) {
      const fields = new Set<string>();
      records.forEach((record) => {
        Object.keys(record).forEach((key) => {
          fields.add(key);
        });
      });
      setAvailableFields(Array.from(fields).sort());

      if (selectedFields.length === 0) {
        setSelectedFields(Array.from(fields));
      }
    }
  }, [records, selectedFields.length]);

  useEffect(() => {
    setTasks(downloadManager.getTasks());
  }, [downloadManager]);

  const handleFormatChange = (format: ExportFormat) => {
    setSelectedFormats((prev) => {
      const updated = prev.includes(format)
        ? prev.filter((f) => f !== format)
        : [...prev, format];

      localStorage.setItem(
        'exportSettings',
        JSON.stringify({
          formats: updated,
          selectedFields,
        })
      );

      return updated;
    });
  };

  const handleFieldChange = (field: string) => {
    setSelectedFields((prev) => {
      const updated = prev.includes(field)
        ? prev.filter((f) => f !== field)
        : [...prev, field];

      localStorage.setItem(
        'exportSettings',
        JSON.stringify({
          formats: selectedFormats,
          selectedFields: updated,
        })
      );

      return updated;
    });
  };

  const handleSelectAllFields = () => {
    setSelectedFields(availableFields);
    localStorage.setItem(
      'exportSettings',
      JSON.stringify({
        formats: selectedFormats,
        selectedFields: availableFields,
      })
    );
  };

  const handleClearFields = () => {
    setSelectedFields([]);
    localStorage.setItem(
      'exportSettings',
      JSON.stringify({
        formats: selectedFormats,
        selectedFields: [],
      })
    );
  };

  const handleDownload = async () => {
    if (records.length === 0) {
      alert('No data to export');
      return;
    }

    if (selectedFormats.length === 0) {
      alert('Please select at least one format');
      return;
    }

    if (selectedFields.length === 0) {
      alert('Please select at least one field');
      return;
    }

    const fieldsToExport = selectedFields.filter((field) =>
      availableFields.includes(field)
    );

    for (const format of selectedFormats) {
      const taskId = generateTaskId();
      const filename = generateFilename('export', format);

      const task: ExportTask = {
        id: taskId,
        filename,
        format,
        status: 'queued',
        progress: 0,
        createdAt: Date.now(),
      };

      downloadManager.addTask(task);
      setTasks([...downloadManager.getTasks()]);

      try {
        downloadManager.updateTaskStatus(taskId, 'processing');
        setTasks([...downloadManager.getTasks()]);

        const content = exportRecords(records, format, {
          selectedFields: fieldsToExport,
        });

        const mimeTypes = {
          csv: 'text/csv;charset=utf-8',
          json: 'application/json;charset=utf-8',
          excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        };

        await downloadFileWithChrome(
          content,
          filename,
          mimeTypes[format]
        );

        downloadManager.updateTaskStatus(taskId, 'completed');
        setTasks([...downloadManager.getTasks()]);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        downloadManager.updateTaskStatus(taskId, 'failed', errorMessage);
        setTasks([...downloadManager.getTasks()]);
      }
    }
  };

  const handleRedownload = async (task: ExportTask) => {
    try {
      downloadManager.updateTaskStatus(task.id, 'processing');
      setTasks([...downloadManager.getTasks()]);

      const fieldsToExport = selectedFields.filter((field) =>
        availableFields.includes(field)
      );

      const content = exportRecords(records, task.format, {
        selectedFields: fieldsToExport,
      });

      const mimeTypes = {
        csv: 'text/csv;charset=utf-8',
        json: 'application/json;charset=utf-8',
        excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      };

      await downloadFileWithChrome(
        content,
        task.filename,
        mimeTypes[task.format]
      );

      downloadManager.updateTaskStatus(task.id, 'completed');
      setTasks([...downloadManager.getTasks()]);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      downloadManager.updateTaskStatus(task.id, 'failed', errorMessage);
      setTasks([...downloadManager.getTasks()]);
    }
  };

  const handleAddSampleData = () => {
    const sampleData: ExportRecord[] = [
      {
        id: '1',
        name: 'Ahmed',
        email: 'ahmed@example.com',
        status: 'active',
        createdAt: '2024-01-01',
      },
      {
        id: '2',
        name: 'Fatima',
        email: 'fatima@example.com',
        status: 'active',
        createdAt: '2024-01-02',
      },
      {
        id: '3',
        name: 'Mohamed',
        email: 'mohamed@example.com',
        status: 'inactive',
        createdAt: '2024-01-03',
      },
    ];

    setRecords(sampleData);
    localStorage.setItem('exportRecords', JSON.stringify(sampleData));
  };

  const handleClearData = () => {
    if (confirm('Are you sure you want to clear all data?')) {
      setRecords([]);
      setSelectedFields([]);
      localStorage.removeItem('exportRecords');
    }
  };

  const getStatusColor = (status: ExportTask['status']) => {
    switch (status) {
      case 'queued':
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'processing':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'completed':
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'failed':
        return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    }
  };

  const getStatusIcon = (status: ExportTask['status']) => {
    switch (status) {
      case 'queued':
        return '⏱';
      case 'processing':
        return '⟳';
      case 'completed':
        return '✓';
      case 'failed':
        return '✕';
    }
  };

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold mb-4 text-black dark:text-white">
              Data Records
            </h2>
            <div className="space-y-3">
              {records.length === 0 ? (
                <div className="p-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700">
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    No data loaded. Click &quot;Add Sample Data&quot; to get started.
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg">
                  <p className="text-sm font-medium text-black dark:text-white">
                    {records.length} record{records.length !== 1 ? 's' : ''} loaded
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                    Fields: {availableFields.join(', ')}
                  </p>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleAddSampleData}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
                >
                  Add Sample Data
                </button>
                {records.length > 0 && (
                  <button
                    onClick={handleClearData}
                    className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
                  >
                    Clear Data
                  </button>
                )}
              </div>
            </div>
          </div>

          <div>
            <h3 className="font-semibold mb-3 text-black dark:text-white">
              Export Formats
            </h3>
            <div className="space-y-2">
              {(['excel', 'csv', 'json'] as const).map((format) => (
                <label
                  key={format}
                  className="flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-900 p-2 rounded transition-colors"
                >
                  <input
                    type="checkbox"
                    checked={selectedFormats.includes(format)}
                    onChange={() => handleFormatChange(format)}
                    className="w-4 h-4 rounded border-zinc-300 cursor-pointer"
                  />
                  <span className="text-sm font-medium text-black dark:text-white capitalize">
                    {format === 'excel' ? 'Excel (XLSX)' : format.toUpperCase()}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div>
            <h3 className="font-semibold mb-3 text-black dark:text-white">
              Select Fields to Export
            </h3>
            {availableFields.length === 0 ? (
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Load data first to select fields
              </p>
            ) : (
              <>
                <div className="flex gap-2 mb-3">
                  <button
                    onClick={handleSelectAllFields}
                    className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white rounded text-sm hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Select All
                  </button>
                  <button
                    onClick={handleClearFields}
                    className="px-3 py-1 bg-zinc-200 dark:bg-zinc-800 text-black dark:text-white rounded text-sm hover:bg-zinc-300 dark:hover:bg-zinc-700 transition-colors"
                  >
                    Clear
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto p-3 bg-zinc-50 dark:bg-zinc-900 rounded border border-zinc-200 dark:border-zinc-800">
                  {availableFields.map((field) => (
                    <label
                      key={field}
                      className="flex items-center gap-2 cursor-pointer hover:bg-zinc-100 dark:hover:bg-zinc-800 p-2 rounded transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFields.includes(field)}
                        onChange={() => handleFieldChange(field)}
                        className="w-4 h-4 rounded border-zinc-300 cursor-pointer"
                      />
                      <span className="text-sm text-black dark:text-white">
                        {field}
                      </span>
                    </label>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div>
        <button
          onClick={handleDownload}
          disabled={records.length === 0 || selectedFormats.length === 0 || selectedFields.length === 0}
          className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-zinc-400 disabled:cursor-not-allowed transition-colors font-semibold text-lg"
        >
          تنزيل (Download)
        </button>
      </div>

      {tasks.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-4 text-black dark:text-white">
            Download Status
          </h2>
          <div className="space-y-3">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="p-4 bg-zinc-100 dark:bg-zinc-900 rounded-lg border border-zinc-200 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-3">
                    <span className="text-lg">{getStatusIcon(task.status)}</span>
                    <div>
                      <p className="font-medium text-black dark:text-white">
                        {task.filename}
                      </p>
                      <p className="text-xs text-zinc-600 dark:text-zinc-400">
                        {task.format.toUpperCase()}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                        task.status
                      )}`}
                    >
                      {task.status.charAt(0).toUpperCase() +
                        task.status.slice(1)}
                    </span>
                    {task.status === 'completed' && (
                      <button
                        onClick={() => handleRedownload(task)}
                        className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors font-medium"
                      >
                        Re-download
                      </button>
                    )}
                  </div>
                </div>

                {task.error && (
                  <p className="text-sm text-red-600 dark:text-red-400">
                    Error: {task.error}
                  </p>
                )}

                {task.status === 'processing' && (
                  <div className="w-full bg-zinc-300 dark:bg-zinc-700 rounded-full h-2 mt-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                      style={{ width: '60%' }}
                    />
                  </div>
                )}

                {task.completedAt && (
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-2">
                    Completed at{' '}
                    {new Date(task.completedAt).toLocaleTimeString()}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
