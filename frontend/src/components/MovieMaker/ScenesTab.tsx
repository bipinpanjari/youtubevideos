import { useState, useEffect } from 'react';
import { generateShots } from '../../services/movieServiceExtended';

interface ScenesTabProps {
    parsedScript: any;
    onUpdate?: (updatedScript: any) => void;
}

export default function ScenesTab({ parsedScript, onUpdate }: ScenesTabProps) {
    const [scenes, setScenes] = useState<any[]>(parsedScript.scenes || []);
    const [selectedSceneIndex, setSelectedSceneIndex] = useState(0);
    const [expandedScene, setExpandedScene] = useState<string | null>(null);
    const [generatingShots, setGeneratingShots] = useState<string | null>(null);

    // Local state for shots cache
    const [sceneShots, setSceneShots] = useState<Record<string, any[]>>({});

    const selectedScene = scenes[selectedSceneIndex];

    const handleGenerateShots = async (scene: any) => {
        setGeneratingShots(scene.id);
        try {
            const shots = await generateShots(scene, parsedScript.characters);
            setSceneShots(prev => ({
                ...prev,
                [scene.id]: shots
            }));
            setExpandedScene(scene.id);
        } catch (error) {
            console.error('Failed to generate shots', error);
            alert('Failed to generate shots');
        } finally {
            setGeneratingShots(null);
        }
    };

    return (
        <div className="h-full flex overflow-hidden">
            {/* Sidebar: Scene List */}
            <div className="w-1/4 border-r border-border bg-card/30 overflow-y-auto custom-scrollbar">
                <div className="p-4 border-b border-border">
                    <h3 className="font-semibold">Scenes ({scenes.length})</h3>
                </div>
                <div className="flex flex-col">
                    {scenes.map((scene, index) => (
                        <button
                            key={scene.id}
                            onClick={() => setSelectedSceneIndex(index)}
                            className={`p-3 text-left border-b border-border transition-colors hover:bg-accent/50 ${index === selectedSceneIndex ? 'bg-primary/10 border-l-4 border-l-primary' : ''
                                }`}
                        >
                            <div className="flex justify-between items-start mb-1">
                                <span className="font-bold text-sm">SCENE {scene.number}</span>
                                <span className="text-xs px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                    {scene.location.type}
                                </span>
                            </div>
                            <div className="text-sm font-medium truncate mb-1">
                                {scene.location.name}
                            </div>
                            <div className="flex justify-between text-xs text-muted-foreground">
                                <span>{scene.location.timeOfDay || 'DAY'}</span>
                                <span>{scene.dialogues.length} lines</span>
                            </div>
                        </button>
                    ))}
                </div>
            </div>

            {/* Main Content: Scene Detail & Shots */}
            <div className="flex-1 overflow-y-auto custom-scrollbar bg-background p-6">
                {selectedScene && (
                    <div className="max-w-4xl mx-auto">
                        {/* Scene Header */}
                        <div className="mb-6 p-6 border border-border rounded-lg bg-card bg-gradient-to-r from-card to-background">
                            <div className="flex justify-between items-start mb-4">
                                <div>
                                    <h2 className="text-2xl font-bold mb-1">
                                        {selectedScene.number}. {selectedScene.location.type} {selectedScene.location.name} - {selectedScene.location.timeOfDay}
                                    </h2>
                                    <p className="text-muted-foreground italic">
                                        {selectedScene.description}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-mono text-muted-foreground">
                                        ~{Math.ceil(selectedScene.dialogues.reduce((acc: number, d: any) => acc + d.estimatedDuration, 0))}s Duration
                                    </div>
                                </div>
                            </div>

                            {/* Action Buttons */}
                            <div className="flex gap-3 mt-4">
                                <button
                                    onClick={() => handleGenerateShots(selectedScene)}
                                    disabled={!!generatingShots}
                                    className="btn-primary"
                                >
                                    {generatingShots === selectedScene.id ? (
                                        <span className="flex items-center gap-2">
                                            <span className="spinner w-4 h-4" /> Generating...
                                        </span>
                                    ) : (
                                        "🎬 Generate Shot List"
                                    )}
                                </button>
                                <button className="btn-outline">
                                    ✏️ Edit Scene
                                </button>
                            </div>
                        </div>

                        {/* Shots List or Script View */}
                        {sceneShots[selectedScene.id] ? (
                            <div className="space-y-6">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-xl font-bold">Shot List ({sceneShots[selectedScene.id].length})</h3>
                                    <div className="flex gap-2 text-sm text-muted-foreground">
                                        <span>🎥 Camera</span>
                                        <span>•</span>
                                        <span>🗣️ Dialogue</span>
                                    </div>
                                </div>

                                <div className="grid gap-4">
                                    {sceneShots[selectedScene.id].map((shot, idx) => (
                                        <ShotCard
                                            key={shot.id}
                                            shot={shot}
                                            index={idx}
                                            scene={selectedScene}
                                        />
                                    ))}
                                </div>
                            </div>
                        ) : (
                            // Default View: Script Breakdown
                            <div className="space-y-4">
                                <h3 className="text-lg font-semibold border-b border-border pb-2">Script Breakdown</h3>
                                {selectedScene.action.length > 0 && (
                                    <div className="p-3 bg-muted/20 rounded-md italic text-muted-foreground border-l-2 border-muted">
                                        {selectedScene.action[0]}
                                    </div>
                                )}

                                {selectedScene.dialogues.map((dialogue: any) => (
                                    <div key={dialogue.id} className="ml-4 pl-4 border-l-2 border-primary/20 hover:border-primary/50 transition-colors py-1">
                                        <div className="font-bold text-sm text-primary mb-0.5">
                                            {dialogue.characterName}
                                            {dialogue.parenthetical && <span className="text-muted-foreground font-normal italic ml-1">{dialogue.parenthetical}</span>}
                                        </div>
                                        <div className="">{dialogue.text}</div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

function ShotCard({ shot, index, scene }: { shot: any, index: number, scene: any }) {
    // Find dialogues for this shot
    const dialogues = scene.dialogues.filter((d: any) => shot.dialogueIds.includes(d.id));

    return (
        <div className="card p-0 overflow-hidden border-l-4 border-l-blue-500">
            <div className="flex flex-col md:flex-row">
                {/* Visual Info (Left) */}
                <div className="bg-muted/10 p-4 flex-1 border-r border-border md:w-2/3">
                    <div className="flex justify-between items-center mb-2">
                        <span className="font-bold text-xs uppercase bg-blue-100 text-blue-800 px-2 py-0.5 rounded">
                            #{index + 1} {shot.type}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground">
                            {shot.duration.toFixed(1)}s
                        </span>
                    </div>
                    <div className="mb-3">
                        <h4 className="text-sm font-semibold text-muted-foreground mb-1">VISUAL PROMPT</h4>
                        <p className="text-sm">{shot.visualDescription}</p>
                    </div>
                    <div className="flex gap-2">
                        {shot.charactersPresent.map((char: string) => (
                            <span key={char} className="text-xs bg-muted px-2 py-1 rounded">
                                👤 {char}
                            </span>
                        ))}
                    </div>
                </div>

                {/* Audio/Dialogue Info (Right) */}
                <div className="p-4 md:w-1/3 bg-muted/5 flex flex-col justify-center">
                    {dialogues.length > 0 ? (
                        <div className="space-y-3">
                            {dialogues.map((d: any) => (
                                <div key={d.id} className="text-sm">
                                    <span className="font-bold block text-xs text-primary">{d.characterName}</span>
                                    <span className="italic text-muted-foreground">"{d.text.substring(0, 50)}{d.text.length > 50 ? '...' : ''}"</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-sm text-muted-foreground italic text-center">
                            (No Dialogue - Action/Music only)
                        </div>
                    )}
                    <div className="mt-auto pt-3 flex justify-end">
                        <button className="btn-ghost text-xs px-2 h-6">
                            🔊 Preview Audio
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
