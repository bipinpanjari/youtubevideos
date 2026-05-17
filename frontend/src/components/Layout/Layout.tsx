import { ReactNode } from 'react';
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels';
import ThemeToggle from '../ThemeToggle';

interface LayoutProps {
    children: ReactNode;
}

export default function Layout({ children }: LayoutProps) {
    return (
        <div className="h-screen w-screen flex flex-col overflow-hidden">
            {/* Top Bar */}
            <header className="h-14 border-b border-border bg-card px-4 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <h1 className="text-lg font-bold">AI Video Maker</h1>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>Untitled Project</span>
                        <span className="text-xs bg-muted px-2 py-0.5 rounded">Auto-saved</span>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <ThemeToggle />
                    <button className="btn-ghost text-sm">
                        Save
                    </button>
                    <button className="btn-outline text-sm">
                        Preview
                    </button>
                    <button className="btn-primary text-sm">
                        Export
                    </button>
                </div>
            </header>

            {/* Main Content Area */}
            <div className="flex-1 overflow-hidden">
                <PanelGroup direction="horizontal">
                    {/* Left Panel - Canvas & Timeline (60%) */}
                    <Panel defaultSize={60} minSize={40}>
                        <div className="h-full flex flex-col bg-muted/20">
                            {/* Video Preview Canvas */}
                            <div className="flex-1 p-4 flex items-center justify-center">
                                <div className="w-full max-w-4xl aspect-video bg-black rounded-lg shadow-2xl flex items-center justify-center">
                                    <div className="text-white/50 text-center">
                                        <div className="text-6xl mb-4">🎬</div>
                                        <p className="text-lg">Video Preview</p>
                                        <p className="text-sm text-white/30 mt-2">Your video will appear here</p>
                                    </div>
                                </div>
                            </div>

                            {/* Timeline */}
                            <div className="h-64 border-t border-border bg-card p-4 overflow-auto custom-scrollbar">
                                <div className="mb-2 flex items-center justify-between">
                                    <h3 className="font-semibold text-sm">Timeline</h3>
                                    <div className="flex items-center gap-2">
                                        <button className="btn-ghost text-xs px-2 py-1">
                                            Zoom In
                                        </button>
                                        <button className="btn-ghost text-xs px-2 py-1">
                                            Zoom Out
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <div className="timeline-track">
                                        <div className="text-xs text-muted-foreground mb-1 px-2">Video Track 1</div>
                                    </div>
                                    <div className="timeline-track">
                                        <div className="text-xs text-muted-foreground mb-1 px-2">Video Track 2</div>
                                    </div>
                                    <div className="timeline-track">
                                        <div className="text-xs text-muted-foreground mb-1 px-2">Subtitles</div>
                                    </div>
                                    <div className="timeline-track">
                                        <div className="text-xs text-muted-foreground mb-1 px-2">Voiceover</div>
                                    </div>
                                    <div className="timeline-track">
                                        <div className="text-xs text-muted-foreground mb-1 px-2">Music</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </Panel>

                    <PanelResizeHandle className="w-1 bg-border hover:bg-primary transition-colors" />

                    {/* Right Panel - Script Editor & Controls (40%) */}
                    <Panel defaultSize={40} minSize={30}>
                        <div className="h-full overflow-auto custom-scrollbar bg-background">
                            {children}
                        </div>
                    </Panel>
                </PanelGroup>
            </div>
        </div>
    );
}
