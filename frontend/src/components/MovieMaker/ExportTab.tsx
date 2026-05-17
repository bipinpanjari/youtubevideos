import { useState, useEffect } from 'react';
import axios from 'axios';

interface ExportTabProps {
    parsedScript: any;
}

export default function ExportTab({ parsedScript }: ExportTabProps) {
    const [isExporting, setIsExporting] = useState(false);
    const [jobId, setJobId] = useState<string | null>(null);
    const [progress, setProgress] = useState(0);
    const [status, setStatus] = useState<string>('idle'); // idle, processing, completed, failed
    const [downloadUrl, setDownloadUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    // Poll for status if processing
    useEffect(() => {
        let interval: NodeJS.Timeout;

        if (status === 'processing' && jobId) {
            interval = setInterval(async () => {
                try {
                    const response = await axios.get(`http://localhost:3000/api/export/status/${jobId}`);
                    const data = response.data.data;

                    if (data.status === 'completed') {
                        setStatus('completed');
                        setProgress(100);
                        setDownloadUrl(`http://localhost:3000${data.outputPath}`);
                        clearInterval(interval);
                    } else if (data.status === 'failed') {
                        setStatus('failed');
                        setError(data.error || 'Export failed');
                        clearInterval(interval);
                    } else {
                        // processing
                        setProgress(data.progress || 0);
                    }
                } catch (err) {
                    console.error('Failed to poll status:', err);
                }
            }, 1000);
        }

        return () => {
            if (interval) clearInterval(interval);
        };
    }, [status, jobId]);

    const handleExport = async () => {
        setIsExporting(true);
        setError(null);
        setProgress(0);
        setDownloadUrl(null);

        try {
            // In a real app, we'd send the project ID. For now, we mock it or send a dummy ID.
            // The backend ExportService just mocks the render anyway for now.
            const response = await axios.post('http://localhost:3000/api/export/render', {
                projectId: 'temp-project-id'
            });

            if (response.data.success) {
                setJobId(response.data.data.jobId);
                setStatus('processing');
            } else {
                throw new Error(response.data.error);
            }
        } catch (err: any) {
            setError(err.message || 'Failed to start export');
            setStatus('failed');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto p-8">
            <h3 className="text-2xl font-bold mb-6">📢 Export Your Movie</h3>

            <div className="card p-8">
                <div className="flex flex-col items-center justify-center text-center space-y-6">

                    <div className="space-y-2">
                        <h4 className="text-xl font-semibold">Ready to Render?</h4>
                        <p className="text-muted-foreground max-w-md mx-auto">
                            Your movie will be rendered at 720p 30fps.
                            (Duration: {parsedScript?.metadata?.estimatedDuration || 0}s estimated)
                        </p>
                    </div>

                    {status === 'idle' && (
                        <button
                            onClick={handleExport}
                            disabled={isExporting}
                            className="btn-primary text-lg px-8 py-3 w-48"
                        >
                            {isExporting ? 'Starting...' : '🎬 Render Video'}
                        </button>
                    )}

                    {status === 'processing' && (
                        <div className="w-full max-w-md space-y-2">
                            <div className="flex justify-between text-sm">
                                <span>Rendering...</span>
                                <span>{progress}%</span>
                            </div>
                            <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-primary transition-all duration-300"
                                    style={{ width: `${progress}%` }}
                                />
                            </div>
                            <p className="text-xs text-muted-foreground animate-pulse">
                                Extracting clips • Mixing audio • Encoding
                            </p>
                        </div>
                    )}

                    {status === 'completed' && downloadUrl && (
                        <div className="space-y-4 animate-in fade-in zoom-in duration-300">
                            <div className="text-green-500 text-6xl">✅</div>
                            <h3 className="text-xl font-bold">Export Complete!</h3>
                            <a
                                href={downloadUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="btn-primary inline-flex items-center gap-2"
                            >
                                ⬇️ Download Video
                            </a>
                            <button onClick={() => setStatus('idle')} className="btn-ghost block mx-auto mt-2">
                                Render Another
                            </button>
                        </div>
                    )}

                    {status === 'failed' && (
                        <div className="text-red-500 bg-red-500/10 p-4 rounded-lg">
                            <h4 className="font-bold">Export Failed</h4>
                            <p className="text-sm">{error}</p>
                            <button onClick={handleExport} className="btn-outline mt-3 border-red-200 hover:bg-red-50 text-red-600">
                                Try Again
                            </button>
                        </div>
                    )}

                </div>
            </div>

            {/* Debug Info */}
            <div className="mt-8 p-4 bg-muted/20 rounded text-xs font-mono text-muted-foreground">
                <p>Status: {status}</p>
                <p>Job ID: {jobId || '-'}</p>
            </div>
        </div>
    );
}
