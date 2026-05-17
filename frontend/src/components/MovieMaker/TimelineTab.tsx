import { useState, useMemo } from 'react';

interface TimelineTabProps {
    parsedScript: any;
}

interface TimelineItem {
    id: string;
    trackId: string;
    start: number;
    duration: number;
    content: string;
    details: any;
}

export default function TimelineTab({ parsedScript }: TimelineTabProps) {
    const [isPlaying, setIsPlaying] = useState(false);
    const [zoom, setZoom] = useState(20); // Pixels per second (default 20)
    const [currentTime, setCurrentTime] = useState(0);

    // Create tracks based on parsed script
    // Track 1: Video (Shots)
    // Track 2: Dialogue (Voice)
    // Track 3: Music (Background)
    // Track 4: SFX

    const tracks = [
        { id: 'video', name: '🎥 Video', color: 'bg-blue-500', border: 'border-blue-400', height: 64 },
        { id: 'dialogue', name: '🗣️ Voice', color: 'bg-green-500', border: 'border-green-400', height: 48 },
        { id: 'music', name: '🎵 Music', color: 'bg-purple-500', border: 'border-purple-400', height: 32 },
        { id: 'sfx', name: '🔊 SFX', color: 'bg-yellow-500', border: 'border-yellow-400', height: 32 },
    ];

    // Process script into timeline items
    const timelineItems = useMemo(() => {
        if (!parsedScript) return [];

        let currentTimeCursor = 0;
        const items: any[] = [];

        parsedScript.scenes.forEach((scene: any) => {
            // Scene Start
            // items.push({ type: 'scene_start', time: currentTimeCursor, ... });

            scene.dialogues.forEach((dialogue: any) => {
                items.push({
                    id: dialogue.id,
                    trackId: 'dialogue',
                    start: currentTimeCursor,
                    duration: dialogue.estimatedDuration,
                    content: `${dialogue.characterName}: ${dialogue.text}`,
                    details: dialogue
                });
                currentTimeCursor += dialogue.estimatedDuration;
            });

            // Add a small gap between scenes of 2 seconds
            currentTimeCursor += 2;
        });

        return items;
    }, [parsedScript]);

    const totalDuration = timelineItems.length > 0
        ? timelineItems[timelineItems.length - 1].start + timelineItems[timelineItems.length - 1].duration
        : 60;

    return (
        <div className="h-full flex flex-col pt-4">
            {/* Timeline Controls */}
            <div className="px-6 pb-4 border-b border-border bg-card/50 flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <button
                        className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90"
                        onClick={() => setIsPlaying(!isPlaying)}
                    >
                        {isPlaying ? '⏸️' : '▶️'}
                    </button>

                    <div className="text-2xl font-mono font-bold">
                        {formatTime(currentTime)}
                    </div>

                    <div className="flex items-center gap-2 text-xs text-muted-foreground ml-4">
                        <button className="btn-ghost px-2" onClick={() => setCurrentTime(0)}>⏮️</button>
                        <button className="btn-ghost px-2">⏭️</button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <span className="text-xs text-muted-foreground">Zoom</span>
                    <input
                        type="range"
                        min="10"
                        max="100"
                        value={zoom}
                        onChange={(e) => setZoom(Number(e.target.value))}
                        className="w-24"
                    />
                </div>
            </div>

            {/* Timeline Tracks Area */}
            <div className="flex-1 overflow-auto bg-background/50 relative custom-scrollbar">
                <div className="min-w-full flex" style={{ width: Math.max(totalDuration * zoom + 200, 1000) }}>

                    {/* Track Headers */}
                    <div className="w-32 flex-shrink-0 sticky left-0 z-10 bg-card border-r border-border shadow-lg">
                        <div className="h-8 border-b border-border bg-muted/50"></div> {/* Ruler spacer */}
                        {tracks.map(track => (
                            <div
                                key={track.id}
                                className={`border-b border-border flex items-center px-3 font-semibold text-xs text-muted-foreground`}
                                style={{ height: track.height }}
                            >
                                {track.name}
                            </div>
                        ))}
                    </div>

                    {/* Track Content */}
                    <div className="flex-1 relative">
                        {/* Time Ruler */}
                        <div className="h-8 border-b border-border bg-muted/30 relative select-none">
                            {Array.from({ length: Math.ceil(totalDuration / 5) + 5 }).map((_, i) => (
                                <div
                                    key={i}
                                    className="absolute top-0 bottom-0 border-l border-border/50 text-[10px] text-muted-foreground pl-1"
                                    style={{ left: i * 5 * zoom }}
                                >
                                    {formatTime(i * 5)}
                                </div>
                            ))}
                        </div>

                        {/* Playhead */}
                        <div
                            className="absolute top-0 bottom-0 w-0.5 bg-red-500 z-20 pointer-events-none"
                            style={{ left: currentTime * zoom }}
                        >
                            <div className="w-3 h-3 bg-red-500 -ml-1.5 rotate-45 -mt-1.5 shadow"></div>
                        </div>

                        {/* Tracks */}
                        {tracks.map(track => (
                            <div
                                key={track.id}
                                className="border-b border-border relative bg-card/20"
                                style={{ height: track.height }}
                            >
                                {/* Render Items for this track */}
                                {timelineItems.filter(item => item.trackId === track.id).map((item: TimelineItem) => (
                                    <div
                                        key={item.id}
                                        className={`${track.color} opacity-90 rounded overflow-hidden text-[10px] px-2 whitespace-nowrap border ${track.border} absolute top-1 bottom-1 text-white shadow-sm flex items-center`}
                                        style={{
                                            left: item.start * zoom,
                                            width: item.duration * zoom,
                                        }}
                                        title={item.content}
                                    >
                                        <span className="truncate">{item.content}</span>
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    const ms = Math.floor((seconds % 1) * 10);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${ms}`;
}
