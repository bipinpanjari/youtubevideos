import { ParsedScene, ParsedDialogue, ParsedCharacter } from '../screenplay/parser';

export interface Shot {
    id: string;
    sceneId: string;
    shotNumber: number;
    type: 'wide' | 'medium' | 'closeup' | 'over-shoulder' | 'establish';
    visualDescription: string;
    dialogueIds: string[];
    charactersPresent: string[];
    duration: number;
    cameraMovement?: string;
}

/**
 * Generate shots from a parsed scene using cinematic heuristics
 */
export function generateShotsForScene(
    scene: ParsedScene,
    characters: ParsedCharacter[] // Context for character details
): Shot[] {
    const shots: Shot[] = [];
    let shotCount = 0;

    // 1. Establish Shot (First shot of scene)
    // Usually covers the location description and first action
    const establishDuration = Math.max(3, scene.description.length / 20); // Rough estimate
    shots.push({
        id: `shot_${scene.number}_${++shotCount}`,
        sceneId: scene.id,
        shotNumber: shotCount,
        type: 'establish',
        visualDescription: `${scene.location.type === 'EXT' ? 'Exterior' : 'Interior'} of ${scene.location.name}, ${scene.location.timeOfDay || 'day'}. ${scene.action[0] || ''}`,
        dialogueIds: [], // Usually no dialogue in establishing shot unless VO
        charactersPresent: [], // Will determine based on first dialogue
        duration: establishDuration,
        cameraMovement: 'static'
    });

    // 2. Process Dialogues to create shots
    // Strategy: Group dialogues. 
    // - Monologue > 2 lines -> Close up
    // - Rapid exchange -> Over shoulder or Two-shot (Medium)

    let currentDialogueGroup: ParsedDialogue[] = [];

    scene.dialogues.forEach((dialogue, index) => {
        currentDialogueGroup.push(dialogue);

        // Determine if we should break for a new shot
        const nextDialogue = scene.dialogues[index + 1];
        const isLast = !nextDialogue;
        const isSpeakerChange = nextDialogue && nextDialogue.characterName !== dialogue.characterName;

        // Heuristic: Break shot if...
        // 1. Speaker changes (Shot/Reverse Shot pattern)
        // 2. Current group is getting too long (>10s)
        // 3. It's the last dialogue

        const currentDuration = currentDialogueGroup.reduce((sum, d) => sum + d.estimatedDuration, 0);

        if (isSpeakerChange || isLast || currentDuration > 10) {
            // Create shot for this group
            const primarySpeaker = currentDialogueGroup[0].characterName;

            shots.push({
                id: `shot_${scene.number}_${++shotCount}`,
                sceneId: scene.id,
                shotNumber: shotCount,
                type: isSpeakerChange ? 'over-shoulder' : 'closeup', // Simple default
                visualDescription: `${primarySpeaker} speaking. ${currentDialogueGroup[0].parenthetical || ''}`,
                dialogueIds: currentDialogueGroup.map(d => d.id),
                charactersPresent: [primarySpeaker], // Naive, assumes only speaker is relevant
                duration: currentDuration + 1, // +1s padding
                cameraMovement: 'static'
            });

            currentDialogueGroup = [];
        }
    });

    // 3. Post-process to refine descriptions and characters
    // (In a real AI system, we'd use an LLM here to generate rich visual prompts)

    return shots;
}

/**
 * AI-Enhanced Shot Generation (Placeholder/Extensible)
 * This would call OpenAI/Claude to get better camera directions
 */
export async function generateCinematicShots(scene: ParsedScene): Promise<Shot[]> {
    // Placeholder for future AI implementation
    // For now, return heuristic version
    return generateShotsForScene(scene, []);
}
