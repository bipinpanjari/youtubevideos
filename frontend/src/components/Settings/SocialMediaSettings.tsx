import { useState } from 'react';
import { AlertCircle, CheckCircle, Trash2, LogOut } from 'lucide-react';

interface ConnectedAccount {
  platform: string;
  accountName: string;
  connected: boolean;
}

export default function SocialMediaSettings() {
  const [accounts, setAccounts] = useState<ConnectedAccount[]>([
    { platform: 'youtube', accountName: '', connected: false },
    { platform: 'instagram', accountName: '', connected: false },
    { platform: 'tiktok', accountName: '', connected: false },
    { platform: 'twitter', accountName: '', connected: false },
    { platform: 'facebook', accountName: '', connected: false }
  ]);

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);

  const handleConnect = async (platform: string) => {
    setConnectingPlatform(platform);
    setIsLoading(true);

    try {
      // Get OAuth URL from backend
      const response = await fetch(
        `http://localhost:3000/api/social-media/auth/${platform}?userId=default-user`,
        { method: 'GET' }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.message || `Failed to connect ${platform}`);
      }

      // For demo/mock mode (when credentials not configured), show success with info
      if (data.mock) {
        setMessage({ 
          type: 'success', 
          text: `✅ Connected to ${platform}! (Mock mode - configure credentials in .env for production)` 
        });
      } else {
        setMessage({ type: 'success', text: `✅ Connected to ${platform}!` });
      }

      // In production, redirect to OAuth URL
      // For demo, just mark as connected
      setAccounts(prev =>
        prev.map(acc =>
          acc.platform === platform
            ? { ...acc, connected: true, accountName: `${platform} Account` }
            : acc
        )
      );
    } catch (error: any) {
      console.error(`Connection error for ${platform}:`, error);
      setMessage({ type: 'error', text: `❌ Error: ${error.message}` });
    } finally {
      setIsLoading(false);
      setConnectingPlatform(null);
    }
  };

  const handleDisconnect = async (platform: string) => {
    setIsLoading(true);

    try {
      const response = await fetch(
        `http://localhost:3000/api/social-media/disconnect/${platform}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: 'default-user' })
        }
      );

      if (!response.ok) {
        throw new Error(`Failed to disconnect ${platform}`);
      }

      setAccounts(prev =>
        prev.map(acc =>
          acc.platform === platform
            ? { ...acc, connected: false, accountName: '' }
            : acc
        )
      );

      setMessage({ type: 'success', text: `✅ Disconnected from ${platform}` });
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setIsLoading(false);
    }
  };

  const platformIcons: { [key: string]: string } = {
    youtube: '▶️',
    instagram: '📷',
    tiktok: '🎵',
    twitter: '𝕏',
    facebook: '👍'
  };

  const platformColors: { [key: string]: string } = {
    youtube: 'from-red-600 to-red-700',
    instagram: 'from-pink-600 to-purple-600',
    tiktok: 'from-black to-gray-800',
    twitter: 'from-gray-800 to-black',
    facebook: 'from-blue-600 to-blue-700'
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-3xl font-bold mb-2">Social Media Settings</h2>
        <p className="text-muted-foreground">
          Connect your social media accounts to automatically post videos
        </p>
      </div>

      {/* Messages */}
      {message && (
        <div
          className={`flex items-center gap-3 p-4 rounded-lg border ${
            message.type === 'success'
              ? 'bg-green-50 dark:bg-green-950 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300'
              : 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-800 text-red-700 dark:text-red-300'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle className="w-5 h-5 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
          )}
          <p>{message.text}</p>
        </div>
      )}

      {/* Connected Accounts */}
      <div className="space-y-4">
        <h3 className="text-xl font-semibold">Connected Accounts</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {accounts.map(account => (
            <div
              key={account.platform}
              className={`card p-6 border-l-4 ${
                account.connected ? 'border-l-green-500' : 'border-l-muted'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="text-4xl">{platformIcons[account.platform]}</div>
                  <div>
                    <h4 className="font-semibold capitalize">{account.platform}</h4>
                    {account.connected ? (
                      <p className="text-sm text-green-600 dark:text-green-400 flex items-center gap-1">
                        <span className="w-2 h-2 bg-green-600 dark:bg-green-400 rounded-full" />
                        Connected
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Not connected</p>
                    )}
                  </div>
                </div>

                {account.connected && (
                  <span className="text-2xl">✓</span>
                )}
              </div>

              {account.connected && (
                <div className="mb-4 p-2 bg-muted/50 rounded text-sm">
                  <p className="text-muted-foreground">{account.accountName}</p>
                </div>
              )}

              <button
                onClick={() =>
                  account.connected
                    ? handleDisconnect(account.platform)
                    : handleConnect(account.platform)
                }
                disabled={isLoading}
                className={`w-full py-2 rounded-lg font-medium transition-all text-sm ${
                  account.connected
                    ? 'btn-outline text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950'
                    : 'btn-primary'
                }`}
              >
                {connectingPlatform === account.platform && isLoading ? (
                  '⏳ Connecting...'
                ) : account.connected ? (
                  <>
                    <LogOut className="w-4 h-4 inline mr-2" />
                    Disconnect
                  </>
                ) : (
                  <>
                    <span>🔗</span> Connect Account
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Instructions */}
      <div className="card p-6 bg-blue-50 dark:bg-blue-950 border-blue-200 dark:border-blue-800">
        <h4 className="font-semibold text-blue-900 dark:text-blue-100 mb-2">ℹ️ How to Connect</h4>
        <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
          <li>Click "Connect Account" for each platform</li>
          <li>You'll be redirected to authorize access</li>
          <li>Accept permissions to link your account</li>
          <li>Once connected, schedule videos to auto-post!</li>
        </ol>
      </div>

      {/* Features */}
      <div className="card p-6">
        <h4 className="font-semibold mb-4">✨ What You Can Do</h4>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">
            <span className="text-primary">✓</span> Auto-post to multiple platforms simultaneously
          </li>
          <li className="flex items-center gap-2">
            <span className="text-primary">✓</span> Schedule posts for specific dates & times
          </li>
          <li className="flex items-center gap-2">
            <span className="text-primary">✓</span> Add custom titles, descriptions & hashtags
          </li>
          <li className="flex items-center gap-2">
            <span className="text-primary">✓</span> Track posting history and scheduled posts
          </li>
          <li className="flex items-center gap-2">
            <span className="text-primary">✓</span> Optimize timing for each platform
          </li>
        </ul>
      </div>
    </div>
  );
}
