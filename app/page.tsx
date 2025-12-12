'use client';

import { useState } from 'react';
import { DownloadsTab } from '@/app/components/DownloadsTab';

export default function Home() {
  const [activeTab, setActiveTab] = useState<'data' | 'downloads'>('downloads');

  return (
    <div className="flex min-h-screen bg-zinc-50 font-sans dark:bg-black">
      <main className="flex w-full flex-col bg-white dark:bg-black">
        <div className="border-b border-zinc-200 dark:border-zinc-800">
          <div className="flex gap-4 px-6 py-4">
            <button
              onClick={() => setActiveTab('data')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'data'
                  ? 'bg-zinc-100 text-black dark:bg-zinc-900 dark:text-white'
                  : 'text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Data
            </button>
            <button
              onClick={() => setActiveTab('downloads')}
              className={`px-4 py-2 rounded-lg transition-colors ${
                activeTab === 'downloads'
                  ? 'bg-zinc-100 text-black dark:bg-zinc-900 dark:text-white'
                  : 'text-zinc-600 hover:text-black dark:text-zinc-400 dark:hover:text-white'
              }`}
            >
              Downloads / تنزيل
            </button>
          </div>
        </div>

        <div className="flex-1 p-6">
          {activeTab === 'downloads' && <DownloadsTab />}
          {activeTab === 'data' && (
            <div className="flex items-center justify-center h-96">
              <p className="text-zinc-500">Data tab content coming soon</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
