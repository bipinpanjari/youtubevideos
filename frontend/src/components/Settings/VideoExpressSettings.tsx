import { useState, useEffect } from 'react';
import * as videoExpressService from '../../services/videoExpressService';

interface VideoExpressSettingsProps {
    onClose: () => void;
}

export default function VideoExpressSettings({ onClose }: VideoExpressSettingsProps) {
    const [status, setStatus] = useState<'checking' | 'connected' | 'disconnected'>('checking');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);

    // Check initial status
    useEffect(() => {
        checkStatus();
    }, []);

    const checkStatus = async () => {
        try {
            const data = await videoExpressService.checkVideoExpressStatus();
            setStatus(data.connected ? 'connected' : 'disconnected');
        } catch (err: any) {
            console.error('Failed to check status:', err);
            setStatus('disconnected');
        }
    };

    const handleConnect = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccess(null);

        try {
            await videoExpressService.connectVideoExpress(email, password);
            setStatus('connected');
            setSuccess('✅ Successfully connected to VideoExpress.ai');
            setEmail('');
            setPassword('');
        } catch (err: any) {
            setError(err.response?.data?.error || err.message || 'Connection failed');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisconnect = async () => {
        setIsLoading(true);
        setError(null);
        setSuccess(null);

        try {
            await videoExpressService.disconnectVideoExpress();
            setStatus('disconnected');
            setSuccess('✅ Disconnected from VideoExpress.ai');
            setEmail('');
            setPassword('');
        } catch (err: any) {
            setError(err.message || 'Disconnection failed');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-card border border-border rounded-lg shadow-lg max-w-md w-full mx-4 p-6">
                <div className="flex items-center justify-between mb-4">
                    <h2 className="text-xl font-bold">🎬 VideoExpress.ai Settings</h2>
                    <button
                        onClick={onClose}
                        className="text-muted-foreground hover:text-foreground text-xl"
                    >
                        ✕
                    </button>
                </div>

                {status === 'checking' && (
                    <div className="text-center py-8">
                        <div className="spinner w-8 h-8 mx-auto mb-4" />
                        <p className="text-muted-foreground">Checking connection...</p>
                    </div>
                )}

                {status === 'connected' && (
                    <div className="space-y-4">
                        <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                            <p className="text-green-800 dark:text-green-200 font-semibold">✅ Connected</p>
                            <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                                Your VideoExpress.ai account is connected and ready to use.
                            </p>
                        </div>

                        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                💡 <strong>How it works:</strong><br />
                                When you generate videos, they'll be created on VideoExpress.ai automatically and imported here.
                            </p>
                        </div>

                        <button
                            onClick={handleDisconnect}
                            disabled={isLoading}
                            className="w-full btn-outline disabled:opacity-50"
                        >
                            {isLoading ? 'Disconnecting...' : '🔌 Disconnect Account'}
                        </button>

                        <button
                            onClick={onClose}
                            className="w-full btn-primary"
                        >
                            Done
                        </button>
                    </div>
                )}

                {status === 'disconnected' && (
                    <form onSubmit={handleConnect} className="space-y-4">
                        <div className="bg-blue-50 dark:bg-blue-950 border border-blue-200 dark:border-blue-800 rounded-lg p-4 mb-4">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                🔐 <strong>Secure Connection:</strong><br />
                                Your credentials are encrypted and stored locally. Never shared with anyone.
                            </p>
                        </div>

                        {error && (
                            <div className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 rounded-lg p-4">
                                <p className="text-red-800 dark:text-red-200 text-sm">❌ {error}</p>
                            </div>
                        )}

                        {success && (
                            <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-4">
                                <p className="text-green-800 dark:text-green-200 text-sm">{success}</p>
                            </div>
                        )}

                        <div>
                            <label className="block text-sm font-medium mb-2">Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="your@email.com"
                                className="input w-full"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Password</label>
                            <input
                                type="password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="••••••••"
                                className="input w-full"
                                required
                                disabled={isLoading}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={isLoading || !email || !password}
                            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            {isLoading ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="spinner" />
                                    Connecting...
                                </span>
                            ) : (
                                '🔗 Connect Account'
                            )}
                        </button>

                        <button
                            type="button"
                            onClick={onClose}
                            className="w-full btn-ghost"
                        >
                            Cancel
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}
