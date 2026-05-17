import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface SocialAccount {
  platform: 'youtube' | 'instagram' | 'tiktok' | 'twitter';
  accountName: string;
  expiresAt?: number;
}

interface PostingJob {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  platforms: string[];
  title: string;
  description: string;
  results?: Record<string, any>;
  error?: string;
  scheduledTime?: number;
}

export const SocialMediaSettings: React.FC<{ userId: string }> = ({ userId }) => {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [connecting, setConnecting] = useState<string | null>(null);
  const [jobs, setJobs] = useState<PostingJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAccounts();
    loadJobs();
  }, [userId]);

  const loadAccounts = async () => {
    try {
      const response = await axios.get(`/api/social-media/accounts?userId=${userId}`);
      setAccounts(response.data.data.accounts);
    } catch (error) {
      console.error('Failed to load accounts:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadJobs = async () => {
    try {
      const response = await axios.get(`/api/social-media/jobs?userId=${userId}`);
      setJobs(response.data.data.jobs);
    } catch (error) {
      console.error('Failed to load jobs:', error);
    }
  };

  const handleConnect = async (platform: string) => {
    setConnecting(platform);
    try {
      const response = await axios.get(
        `/api/social-media/auth/${platform}?userId=${userId}`
      );
      window.location.href = response.data.data.authUrl;
    } catch (error) {
      console.error(`Failed to connect ${platform}:`, error);
      setConnecting(null);
    }
  };

  const handleDisconnect = async (platform: string) => {
    if (!window.confirm(`Disconnect ${platform}?`)) return;

    try {
      await axios.post(`/api/social-media/disconnect/${platform}`, { userId });
      loadAccounts();
    } catch (error) {
      console.error(`Failed to disconnect ${platform}:`, error);
    }
  };

  const platforms = ['youtube', 'instagram', 'tiktok', 'twitter'];
  const platformLabels: Record<string, string> = {
    youtube: 'YouTube',
    instagram: 'Instagram',
    tiktok: 'TikTok',
    twitter: 'Twitter/X'
  };
  const platformColors: Record<string, string> = {
    youtube: 'bg-red-600',
    instagram: 'bg-pink-500',
    tiktok: 'bg-black',
    twitter: 'bg-blue-400'
  };

  return (
    <div className="space-y-6">
      {/* Connected Accounts */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Connected Accounts</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {platforms.map(platform => {
            const account = accounts.find(acc => acc.platform === platform);
            return (
              <div
                key={platform}
                className={`p-4 rounded-lg border-2 ${
                  account
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-300 bg-gray-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div
                      className={`${platformColors[platform]} text-white px-3 py-1 rounded text-sm font-semibold`}
                    >
                      {platformLabels[platform]}
                    </div>
                    {account && (
                      <div>
                        <p className="font-medium">{account.accountName}</p>
                        <p className="text-sm text-gray-600">Connected</p>
                      </div>
                    )}
                  </div>
                  {account ? (
                    <button
                      onClick={() => handleDisconnect(platform)}
                      className="px-3 py-1 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
                    >
                      Disconnect
                    </button>
                  ) : (
                    <button
                      onClick={() => handleConnect(platform)}
                      disabled={connecting === platform}
                      className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm disabled:opacity-50"
                    >
                      {connecting === platform ? 'Connecting...' : 'Connect'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Jobs */}
      <div>
        <h3 className="text-lg font-semibold mb-4">Recent Posting Jobs</h3>
        {jobs.length === 0 ? (
          <p className="text-gray-500">No posting jobs yet</p>
        ) : (
          <div className="space-y-2">
            {jobs.slice(0, 5).map(job => (
              <div key={job.id} className="p-3 border rounded-lg">
                <div className="flex justify-between items-start">
                  <div>
                    <p className="font-medium">{job.title}</p>
                    <p className="text-sm text-gray-600">
                      Platforms: {job.platforms.join(', ')}
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 rounded text-sm font-semibold ${
                      job.status === 'completed'
                        ? 'bg-green-200 text-green-800'
                        : job.status === 'processing'
                        ? 'bg-blue-200 text-blue-800'
                        : job.status === 'failed'
                        ? 'bg-red-200 text-red-800'
                        : 'bg-yellow-200 text-yellow-800'
                    }`}
                  >
                    {job.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SocialMediaSettings;
