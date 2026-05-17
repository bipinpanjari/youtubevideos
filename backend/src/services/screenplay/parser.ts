/**
 * Screenplay Parser Service
 * Parses screenplay format (INT/EXT) and simple dialogue format
 */

export interface ParsedScript {
    characters: ParsedCharacter[];
    scenes: ParsedScene[];
    metadata: {
        totalScenes: number;
        totalDialogues: number;
        estimatedDuration: number;
    };
}

export interface ParsedCharacter {
    id: string;
    name: string;
    dialogueCount: number;
    firstAppearance: number; // scene number
    scenes: number[]; // scene numbers where character appears
}

export interface ParsedScene {
    id: string;
    number: number;
    location: {
        type: 'INT' | 'EXT' | 'UNKNOWN';
        name: string;
        timeOfDay?: string;
    };
    description: string;
    dialogues: ParsedDialogue[];
    action: string[];
}

export interface ParsedDialogue {
    id: string;
    characterName: string;
    text: string;
    parenthetical?: string; // (smiling), (angry), etc.
    estimatedDuration: number; // seconds
}

/**
 * Parse screenplay text into structured format
 */
export function parseScreenplay(scriptText: string): ParsedScript {
    const lines = scriptText.split('\n').map(line => line.trim());

    const scenes: ParsedScene[] = [];
    const characterMap = new Map<string, ParsedCharacter>();

    let currentScene: ParsedScene | null = null;
    let currentCharacter: string | null = null;
    let sceneNumber = 0;

    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];

        if (!line) continue;

        // Scene heading: INT. LOCATION - TIME or EXT. LOCATION - TIME
        if (isSceneHeading(line)) {
            if (currentScene) {
                scenes.push(currentScene);
            }

            sceneNumber++;
            currentScene = parseSceneHeading(line, sceneNumber);
            continue;
        }

        // Character name (all caps, centered)
        if (isCharacterName(line) && currentScene) {
            currentCharacter = line.toUpperCase().trim();

            // Add character to map
            if (!characterMap.has(currentCharacter)) {
                characterMap.set(currentCharacter, {
                    id: `char_${characterMap.size + 1}`,
                    name: currentCharacter,
                    dialogueCount: 0,
                    firstAppearance: sceneNumber,
                    scenes: [sceneNumber]
                });
            } else {
                const char = characterMap.get(currentCharacter)!;
                if (!char.scenes.includes(sceneNumber)) {
                    char.scenes.push(sceneNumber);
                }
            }
            continue;
        }

        // Parenthetical: (smiling), (angry)
        if (isParenthetical(line)) {
            // Store for next dialogue
            continue;
        }

        // Dialogue
        if (currentCharacter && currentScene && !isAction(line)) {
            const dialogue: ParsedDialogue = {
                id: `dlg_${currentScene.dialogues.length + 1}`,
                characterName: currentCharacter,
                text: line,
                estimatedDuration: estimateSpeechDuration(line)
            };

            currentScene.dialogues.push(dialogue);

            const char = characterMap.get(currentCharacter)!;
            char.dialogueCount++;

            continue;
        }

        // Action/description
        if (currentScene) {
            currentScene.action.push(line);
        }
    }

    // Add last scene
    if (currentScene) {
        scenes.push(currentScene);
    }

    // Convert character map to array
    const characters = Array.from(characterMap.values());

    // Calculate metadata
    const totalDialogues = scenes.reduce((sum, scene) => sum + scene.dialogues.length, 0);
    const estimatedDuration = scenes.reduce((sum, scene) =>
        sum + scene.dialogues.reduce((s, d) => s + d.estimatedDuration, 0) + 5, // +5s per scene for action
        0
    );

    return {
        characters,
        scenes,
        metadata: {
            totalScenes: scenes.length,
            totalDialogues,
            estimatedDuration
        }
    };
}

/**
 * Parse simple dialogue format: "Character: Dialogue"
 */
export function parseSimpleDialogue(scriptText: string): ParsedScript {
    const lines = scriptText.split('\n').map(line => line.trim()).filter(Boolean);

    const characterMap = new Map<string, ParsedCharacter>();
    const dialogues: ParsedDialogue[] = [];

    for (const line of lines) {
        // Check for "Character: Dialogue" format
        const match = line.match(/^([A-Z][^:]+):\s*(.+)$/);

        if (match) {
            const characterName = match[1].trim().toUpperCase();
            const dialogueText = match[2].trim();

            // Add character
            if (!characterMap.has(characterName)) {
                characterMap.set(characterName, {
                    id: `char_${characterMap.size + 1}`,
                    name: characterName,
                    dialogueCount: 0,
                    firstAppearance: 1,
                    scenes: [1]
                });
            }

            const char = characterMap.get(characterName)!;
            char.dialogueCount++;

            // Add dialogue
            dialogues.push({
                id: `dlg_${dialogues.length + 1}`,
                characterName,
                text: dialogueText,
                estimatedDuration: estimateSpeechDuration(dialogueText)
            });
        }
    }

    // Create single scene with all dialogues
    const scene: ParsedScene = {
        id: 'scene_1',
        number: 1,
        location: {
            type: 'UNKNOWN',
            name: 'Scene'
        },
        description: '',
        dialogues,
        action: []
    };

    const totalDuration = dialogues.reduce((sum, d) => sum + d.estimatedDuration, 0);

    return {
        characters: Array.from(characterMap.values()),
        scenes: [scene],
        metadata: {
            totalScenes: 1,
            totalDialogues: dialogues.length,
            estimatedDuration: totalDuration
        }
    };
}

// Helper functions

function isSceneHeading(line: string): boolean {
    return /^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)/.test(line.toUpperCase());
}

function parseSceneHeading(line: string, sceneNumber: number): ParsedScene {
    const upperLine = line.toUpperCase();

    let type: 'INT' | 'EXT' | 'UNKNOWN' = 'UNKNOWN';
    if (upperLine.startsWith('INT.')) type = 'INT';
    else if (upperLine.startsWith('EXT.')) type = 'EXT';

    // Extract location and time
    const parts = line.split('-').map(p => p.trim());
    const locationPart = parts[0].replace(/^(INT\.|EXT\.|INT\/EXT\.|I\/E\.)/i, '').trim();
    const timeOfDay = parts[1]?.trim();

    return {
        id: `scene_${sceneNumber}`,
        number: sceneNumber,
        location: {
            type,
            name: locationPart,
            timeOfDay
        },
        description: line,
        dialogues: [],
        action: []
    };
}

function isCharacterName(line: string): boolean {
    // Character names are usually all caps and short
    return line === line.toUpperCase() &&
        line.length > 0 &&
        line.length < 30 &&
        !line.includes('.') &&
        !line.includes('-') &&
        /^[A-Z\s]+$/.test(line);
}

function isParenthetical(line: string): boolean {
    return line.startsWith('(') && line.endsWith(')');
}

function isAction(line: string): boolean {
    // Action is usually mixed case and longer
    return line !== line.toUpperCase() && line.length > 20;
}

function estimateSpeechDuration(text: string): number {
    // Average speaking rate: 150 words per minute = 2.5 words per second
    const words = text.split(/\s+/).length;
    return Math.max(words / 2.5, 1); // Minimum 1 second
}

/**
 * Auto-detect format and parse
 */
export function parseScript(scriptText: string): ParsedScript {
    // Check if it looks like screenplay format
    if (scriptText.match(/^(INT\.|EXT\.)/im)) {
        return parseScreenplay(scriptText);
    }

    // Check if it looks like simple dialogue format
    if (scriptText.match(/^[A-Z][^:]+:\s*.+$/m)) {
        return parseSimpleDialogue(scriptText);
    }

    // Default to simple dialogue
    return parseSimpleDialogue(scriptText);
}
