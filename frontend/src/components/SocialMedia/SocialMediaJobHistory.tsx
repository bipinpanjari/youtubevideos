import React, { useState, useEffect } from 'react';
import axios from 'axios';

interface PostingJob {
  id: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  platforms: string[];
  title: string;
  description: string;
  results?: Record<string, any>;
  error?: string;
  scheduledTime?: number;
  createdAt: number;
}

interface JobHistoryProps {
  userId: string;
  limit?: number;
  refreshInterval?: number;
}

export const SocialMediaJobHistory: React.FC<JobHistoryProps> = ({
  userId,
  limit = 20,
  refreshInterval = 5000
}) => {
  const [jobs, setJobs] = useState<PostingJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState<PostingJob | null>(null);
  const [rescheduleJobId, setRescheduleJobId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [newTime, setNewTime] = useState('');

  useEffect(() => {
    loadJobs();
    const interval = setInterval(loadJobs, refreshInterval);
    return () => clearInterval(interval);
  }, [userId]);

  const loadJobs = async () => {
    try {
      const response = await axios.get(
        `/api/social-media/jobs?userId=${userId}&limit=${limit}`
      );
      setJobs(response.data.data.jobs);
    } catch (error) {
      console.error('Failed to load jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReschedule = async (jobId: string) => {
    try {
      if (!newDate || !newTime) {
        alert('Please set date and time');
        return;
      }

      const dateTime = new Date(`${newDate}T${newTime}`);
      const timestamp = dateTime.getTime();

      if (timestamp <= Date.now()) {
        alert('Scheduled time must be in the future');
        return;
      }

      await axios.post(`/api/social-media/reschedule/${jobId}`, {
        scheduledTime: timestamp
      });

      setRescheduleJobId(null);
      setNewDate('');
      setNewTime('');
      loadJobs();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to reschedule');
    }
  };

  const handleCancel = async (jobId: string) => {
    if (!window.confirm('Cancel this posting job?')) return;

    try {
      await axios.post(`/api/social-media/cancel/${jobId}`);
      loadJobs();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to cancel job');
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'processing':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'failed':
        return 'bg-red-100 text-red-800 border-red-300';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  if (loading && jobs.length === 0) {
    return <div className="p-4 text-center text-gray-500">Loading...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">Posting History</h3>
        <button
          onClick={loadJobs}
          className="px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Refresh
        </button>
      </div>

      {jobs.length === 0 ? (
        <p className="text-gray-500 text-center py-8">No posting jobs yet</p>
      ) : (
        <div className="space-y-3">
          {jobs.map(job => (
            <div key={job.id} className="border rounded-lg p-4 hover:shadow-md transition">
              {/* Job Header */}
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1">
                  <h4 className="font-medium text-lg">{job.title}</h4>
                  <p className="text-sm text-gray-600">{job.description}</p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-sm font-semibold border ${getStatusBadgeColor(
                    job.status
                  )}`}
                >
                  {job.status}
                </span>
              </div>

              {/* Platforms & Date */}
              <div className="flex gap-4 text-sm text-gray-600 mb-3">
                <div>
                  <span className="font-medium">Platforms:</span> {job.platforms.join(', ')}
                </div>
                <div>
                  <span className="font-medium">Posted:</span> {formatDate(job.createdAt)}
                </div>
                {job.scheduledTime && (
                  <div>
                    <span className="font-medium">Scheduled:</span>{' '}
                    {formatDate(job.scheduledTime)}
                  </div>
                )}
              </div>

              {/* Error Message */}
              {job.error && (
                <div className="mb-3 p-2 bg-red-50 border border-red-200 rounded text-sm text-red-700">
                  {job.error}
                </div>
              )}

              {/* Results */}
              {job.results && Object.keys(job.results).length > 0 && (
                <div className="mb-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                  {Object.entries(job.results).map(([platform, result]: [string, any]) => (
                    <div
                      key={platform}
                      className={`p-2 rounded border ${
                        result.success
                          ? 'bg-green-50 border-green-300'
                          : 'bg-red-50 border-red-300'
                      }`}
                    >
                      <div className="font-medium capitalize">{platform}</div>
                      {result.success && result.url && (
                        <a
                          href={result.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline text-sm break-all"
                        >
                          View Post ↗
                        </a>
                      )}
                      {!result.success && (
                        <div className="text-red-600 text-sm">{result.error}</div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedJob(selectedJob?.id === job.id ? null : job)}
                  className="flex-1 px-3 py-1 text-sm border border-blue-500 text-blue-500 rounded hover:bg-blue-50"
                >
                  {selectedJob?.id === job.id ? 'Hide Details' : 'Show Details'}
                </button>

                {job.status === 'pending' && (
                  <>
                    <button
                      onClick={() => setRescheduleJobId(job.id)}
                      className="flex-1 px-3 py-1 text-sm bg-blue-500 text-white rounded hover:bg-blue-600"
                    >
                      Reschedule
                    </button>
                    <button
                      onClick={() => handleCancel(job.id)}
                      className="flex-1 px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600"
                    >
                      Cancel
                    </button>
                  </>
                )}
              </div>

              {/* Detailed View */}
              {selectedJob?.id === job.id && (
                <div className="mt-3 pt-3 border-t space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Job ID:</span> <code className="text-xs">{job.id}</code>
                  </div>
                  {job.results && (
                    <pre className="bg-gray-100 p-2 rounded overflow-auto max-h-200 text-xs">
                      {JSON.stringify(job.results, null, 2)}
                    </pre>
                  )}
                </div>
              )}

              {/* Reschedule Form */}
              {rescheduleJobId === job.id && (
                <div className="mt-3 pt-3 border-t space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={newDate}
                      onChange={e => setNewDate(e.target.value)}
                      className="px-2 py-1 border rounded text-sm"
                    />
                    <input
                      type="time"
                      value={newTime}
                      onChange={e => setNewTime(e.target.value)}
                      className="px-2 py-1 border rounded text-sm"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleReschedule(job.id)}
                      className="flex-1 px-2 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600"
                    >
                      Confirm
                    </button>
                    <button
                      onClick={() => setRescheduleJobId(null)}
                      className="flex-1 px-2 py-1 text-sm bg-gray-400 text-white rounded hover:bg-gray-500"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SocialMediaJobHistory;
