import { useState } from 'react';
import * as movieService from '../../services/movieService';
import ScenesTab from './ScenesTab';
import TimelineTab from './TimelineTab';
import ExportTab from './ExportTab';

interface MovieMakerProps {
    initialScript?: string;
    onBack: () => void;
}

type Tab = 'script' | 'characters' | 'scenes' | 'timeline' | 'export';

export default function MovieMaker({ initialScript = '', onBack }: MovieMakerProps) {
    const [activeTab, setActiveTab] = useState<Tab>('script');
    const [project, setProject] = useState<any>(null);
    const [parsedScript, setParsedScript] = useState<any>(null);

    return (
        <div className="h-full flex flex-col bg-background">
            {/* Header */}
            <div className="border-b border-border bg-card px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <button onClick={onBack} className="btn-ghost mb-2">
                            ← Back
                        </button>
                        <h2 className="text-2xl font-bold">🎬 AI Movie Maker</h2>
                        <p className="text-sm text-muted-foreground mt-1">
                            Create movies with multiple characters, dialogues, and synchronized voices
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <button className="btn-outline">
                            💾 Save Project
                        </button>
                        <button className="btn-outline">
                            📂 Load Project
                        </button>
                    </div>
                </div>
            </div>

            {/* Tab Navigation */}
            <div className="border-b border-border bg-card/50">
                <nav className="flex gap-1 px-6">
                    <TabButton
                        active={activeTab === 'script'}
                        onClick={() => setActiveTab('script')}
                        icon="📝"
                        label="Script"
                    />
                    <TabButton
                        active={activeTab === 'characters'}
                        onClick={() => setActiveTab('characters')}
                        icon="👥"
                        label="Characters"
                        disabled={!parsedScript}
                    />
                    <TabButton
                        active={activeTab === 'scenes'}
                        onClick={() => setActiveTab('scenes')}
                        icon="🎬"
                        label="Scenes"
                        disabled={!parsedScript}
                    />
                    <TabButton
                        active={activeTab === 'timeline'}
                        onClick={() => setActiveTab('timeline')}
                        icon="⏱️"
                        label="Timeline"
                        disabled={!parsedScript}
                    />
                    <TabButton
                        active={activeTab === 'export'}
                        onClick={() => setActiveTab('export')}
                        icon="💾"
                        label="Export"
                        disabled={!parsedScript}
                    />
                </nav>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-auto custom-scrollbar">
                {activeTab === 'script' && (
                    <ScriptTab
                        initialScript={initialScript}
                        onParsed={(parsed) => {
                            setParsedScript(parsed);
                            setActiveTab('characters');
                        }}
                    />
                )}
                {activeTab === 'characters' && parsedScript && (
                    <CharactersTab parsedScript={parsedScript} />
                )}
                {activeTab === 'scenes' && parsedScript && (
                    <ScenesTab parsedScript={parsedScript} />
                )}
                {activeTab === 'timeline' && parsedScript && (
                    <TimelineTab parsedScript={parsedScript} />
                )}
                {activeTab === 'export' && parsedScript && (
                    <ExportTab parsedScript={parsedScript} />
                )}
            </div>
        </div>
    );
}

// Tab Button Component
function TabButton({ active, onClick, icon, label, disabled }: any) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`
        px-4 py-3 flex items-center gap-2 border-b-2 transition-colors
        ${active
                    ? 'border-primary text-primary font-semibold'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
        >
            <span>{icon}</span>
            <span>{label}</span>
        </button>
    );
}

// Script Tab
function ScriptTab({ initialScript = '', onParsed }: { initialScript?: string, onParsed: (parsed: any) => void }) {
    const [script, setScript] = useState(initialScript);
    const [parsing, setParsing] = useState(false);
    const [format, setFormat] = useState<'auto' | 'screenplay' | 'dialogue'>('auto');

    const handleParse = async () => {
        if (!script.trim()) return;

        setParsing(true);
        try {
            const parsed = await movieService.parseScript(script);
            onParsed(parsed);
        } catch (error: any) {
            alert('Failed to parse script: ' + error.message);
        } finally {
            setParsing(false);
        }
    };

    const exampleScreenplay = `INT. COFFEE SHOP - MORNING

Sarah sits at a corner table reading. John enters, looking around.

JOHN
Hey Sarah! Sorry I'm late.

SARAH
(smiling)
No worries! I just got here too.

JOHN
Want your usual?

SARAH
You know me too well.`;

    const exampleDialogue = `John: Hey Sarah! Sorry I'm late.
Sarah: No worries! I just got here too.
John: Want your usual?
Sarah: You know me too well.`;

    return (
        <div className="max-w-6xl mx-auto p-8">
            <div className="card p-6">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xl font-semibold">Write or Import Your Script</h3>
                    <div className="flex items-center gap-3">
                        <select
                            value={format}
                            onChange={(e) => setFormat(e.target.value as any)}
                            className="input text-sm"
                        >
                            <option value="auto">Auto-detect format</option>
                            <option value="screenplay">Screenplay (INT/EXT)</option>
                            <option value="dialogue">Simple Dialogue</option>
                        </select>
                        <button className="btn-outline text-sm">
                            📂 Import File
                        </button>
                    </div>
                </div>

                <textarea
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    placeholder={`Paste your script here or try an example...

SCREENPLAY FORMAT:
${exampleScreenplay}

SIMPLE DIALOGUE FORMAT:
${exampleDialogue}`}
                    className="input min-h-[400px] font-mono text-sm resize-none"
                    rows={20}
                />

                <div className="flex items-center justify-between mt-4">
                    <div className="text-sm text-muted-foreground">
                        {script.split('\n').length} lines • {script.split(/\s+/).length} words
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={() => setScript(exampleScreenplay)}
                            className="btn-ghost text-sm"
                        >
                            Load Screenplay Example
                        </button>
                        <button
                            onClick={() => setScript(exampleDialogue)}
                            className="btn-ghost text-sm"
                        >
                            Load Dialogue Example
                        </button>
                        <button
                            onClick={handleParse}
                            disabled={!script.trim() || parsing}
                            className="btn-primary disabled:opacity-50"
                        >
                            {parsing ? (
                                <span className="flex items-center gap-2">
                                    <span className="spinner w-4 h-4" />
                                    Parsing...
                                </span>
                            ) : (
                                '🔍 Parse Script'
                            )}
                        </button>
                    </div>
                </div>
            </div>

            {/* Format Guide */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                <div className="card p-4">
                    <h4 className="font-semibold mb-2">📜 Screenplay Format</h4>
                    <pre className="text-xs bg-muted/30 p-3 rounded overflow-x-auto">
                        {`INT. LOCATION - TIME

Action description.

CHARACTER NAME
(parenthetical)
Dialogue text here.`}
                    </pre>
                </div>

                <div className="card p-4">
                    <h4 className="font-semibold mb-2">💬 Simple Dialogue Format</h4>
                    <pre className="text-xs bg-muted/30 p-3 rounded overflow-x-auto">
                        {`Character1: Dialogue here.
Character2: Response here.
Character1: More dialogue.`}
                    </pre>
                </div>
            </div>
        </div>
    );
}

// Characters Tab
function CharactersTab({ parsedScript }: { parsedScript: any }) {
    const [characters, setCharacters] = useState(parsedScript.characters || []);
    const [selectedCharacter, setSelectedCharacter] = useState<any>(null);

    return (
        <div className="max-w-7xl mx-auto p-8">
            <div className="mb-6">
                <h3 className="text-xl font-semibold mb-2">Character Management</h3>
                <p className="text-muted-foreground">
                    Configure visual appearance and voice for each character
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Character List */}
                <div className="lg:col-span-1">
                    <div className="card p-4">
                        <h4 className="font-semibold mb-3">Characters ({characters.length})</h4>
                        <div className="space-y-2">
                            {characters.map((char: any) => (
                                <button
                                    key={char.id}
                                    onClick={() => setSelectedCharacter(char)}
                                    className={`
                    w-full text-left p-3 rounded border transition-colors
                    ${selectedCharacter?.id === char.id
                                            ? 'border-primary bg-primary/10'
                                            : 'border-border hover:border-primary/50'
                                        }
                  `}
                                >
                                    <div className="font-semibold">{char.name}</div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                        {char.dialogueCount} lines • Scenes {char.scenes.join(', ')}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Character Editor */}
                <div className="lg:col-span-2">
                    {selectedCharacter ? (
                        <CharacterEditor character={selectedCharacter} />
                    ) : (
                        <div className="card p-12 text-center text-muted-foreground">
                            <div className="text-4xl mb-3">👤</div>
                            <p>Select a character to configure</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

// Character Editor Component
function CharacterEditor({ character }: { character: any }) {
    const [voiceProfile, setVoiceProfile] = useState({
        engine: 'web',
        gender: 'male',
        age: 'adult',
        accent: 'en-US',
        pitch: 0,
        speed: 1.0,
        emotion: 'neutral'
    });

    const testVoice = () => {
        const utterance = new SpeechSynthesisUtterance(
            `Hello, I'm ${character.name}. This is how I sound.`
        );
        utterance.pitch = 1 + (voiceProfile.pitch / 10);
        utterance.rate = voiceProfile.speed;
        window.speechSynthesis.speak(utterance);
    };

    return (
        <div className="card p-6">
            <h4 className="text-lg font-semibold mb-4">
                Editing: {character.name}
            </h4>

            <div className="space-y-6">
                {/* Voice Profile */}
                <div>
                    <h5 className="font-semibold mb-3">🎤 Voice Profile</h5>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-sm font-medium mb-2">Gender</label>
                            <select
                                value={voiceProfile.gender}
                                onChange={(e) => setVoiceProfile({ ...voiceProfile, gender: e.target.value as any })}
                                className="input"
                            >
                                <option value="male">Male</option>
                                <option value="female">Female</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">Age</label>
                            <select
                                value={voiceProfile.age}
                                onChange={(e) => setVoiceProfile({ ...voiceProfile, age: e.target.value as any })}
                                className="input"
                            >
                                <option value="child">Child</option>
                                <option value="young">Young Adult</option>
                                <option value="adult">Adult</option>
                                <option value="elderly">Elderly</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Pitch: {voiceProfile.pitch}
                            </label>
                            <input
                                type="range"
                                min="-10"
                                max="10"
                                value={voiceProfile.pitch}
                                onChange={(e) => setVoiceProfile({ ...voiceProfile, pitch: Number(e.target.value) })}
                                className="w-full"
                            />
                        </div>

                        <div>
                            <label className="block text-sm font-medium mb-2">
                                Speed: {voiceProfile.speed.toFixed(1)}x
                            </label>
                            <input
                                type="range"
                                min="0.5"
                                max="2.0"
                                step="0.1"
                                value={voiceProfile.speed}
                                onChange={(e) => setVoiceProfile({ ...voiceProfile, speed: Number(e.target.value) })}
                                className="w-full"
                            />
                        </div>
                    </div>

                    <button
                        onClick={testVoice}
                        className="btn-primary mt-4"
                    >
                        🔊 Test Voice
                    </button>
                </div>

                {/* Character Stats */}
                <div>
                    <h5 className="font-semibold mb-3">📊 Character Stats</h5>
                    <div className="grid grid-cols-3 gap-4">
                        <div className="bg-muted/30 p-3 rounded">
                            <div className="text-2xl font-bold text-primary">{character.dialogueCount}</div>
                            <div className="text-xs text-muted-foreground">Lines</div>
                        </div>
                        <div className="bg-muted/30 p-3 rounded">
                            <div className="text-2xl font-bold text-primary">{character.scenes.length}</div>
                            <div className="text-xs text-muted-foreground">Scenes</div>
                        </div>
                        <div className="bg-muted/30 p-3 rounded">
                            <div className="text-2xl font-bold text-primary">#{character.firstAppearance}</div>
                            <div className="text-xs text-muted-foreground">First Scene</div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
