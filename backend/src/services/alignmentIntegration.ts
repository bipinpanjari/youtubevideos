/**
 * Script-to-Video Alignment Integration for Automation Workflow
 * This module provides the integration points for aligning scripts to downloaded videos
 */

import scriptVideoAlignmentService from './scriptVideoAlignmentService';

/**
 * Align a downloaded video with a script
 * Used in automation workflows to match script sentences to video segments
 */
export async function alignScriptToDownloadedVideo(
  videoPath: string,
  scriptText: string,
  workflowId: string
): Promise<string> {
  try {
    console.log(`🔍 [${workflowId}] Aligning script to video...`);

    const result = await scriptVideoAlignmentService.alignScriptToVideo(
      videoPath,
      scriptText
    );

    console.log(`✅ [${workflowId}] Script alignment completed!`);
    console.log(`   📊 Matched ${result.segments.length} segments`);
    console.log(`   ⏱️  Total aligned duration: ${result.totalDuration}s`);
    console.log(`   📹 Output: ${result.alignedVideoPath}`);

    return result.alignedVideoPath;
  } catch (error: any) {
    console.error(`❌ [${workflowId}] Script alignment failed:`, error.message);
    throw error;
  }
}

/**
 * Extract transcript from a video without alignment
 */
export async function extractVideoTranscript(videoPath: string): Promise<any[]> {
  try {
    console.log(`📝 Extracting transcript from: ${videoPath}`);
    const transcript = await scriptVideoAlignmentService.extractTranscript(videoPath);
    console.log(`✅ Extracted ${transcript.length} segments`);
    return transcript;
  } catch (error: any) {
    console.error('❌ Transcript extraction failed:', error.message);
    throw error;
  }
}

/**
 * Detect scenes in a video
 */
export async function detectVideoScenes(videoPath: string, threshold?: number): Promise<any[]> {
  try {
    console.log(`🎬 Detecting scenes in: ${videoPath}`);
    const scenes = await scriptVideoAlignmentService.detectVideoScenes(videoPath, threshold);
    console.log(`✅ Detected ${scenes.length} scenes`);
    return scenes;
  } catch (error: any) {
    console.error('❌ Scene detection failed:', error.message);
    throw error;
  }
}

/**
 * Match script to video without assembling
 * Useful for preview/analysis before actual alignment
 */
export async function matchScriptToVideo(
  videoPath: string,
  scriptText: string
): Promise<{
  scriptSentences: any[];
  transcript: any[];
  scenes: any[];
  matches: any[];
  totalDuration: number;
}> {
  try {
    console.log(`🔍 Matching script to video: ${videoPath}`);

    // Extract all necessary data
    const transcript = await scriptVideoAlignmentService.extractTranscript(videoPath);
    const scriptSentences = await scriptVideoAlignmentService.parseScriptSentences(scriptText);
    const scenes = await scriptVideoAlignmentService.detectVideoScenes(videoPath);

    // Match
    const matches = await scriptVideoAlignmentService.matchScriptToVideo(
      scriptSentences,
      transcript,
      scenes
    );

    const totalDuration = matches.reduce(
      (sum, m) => sum + (m.sentence.expectedDuration || 0),
      0
    );

    console.log(`✅ Matching complete: ${matches.length} matches, ${totalDuration}s total duration`);

    return {
      scriptSentences,
      transcript,
      scenes,
      matches,
      totalDuration,
    };
  } catch (error: any) {
    console.error('❌ Script-to-video matching failed:', error.message);
    throw error;
  }
}

export default {
  alignScriptToDownloadedVideo,
  extractVideoTranscript,
  detectVideoScenes,
  matchScriptToVideo,
};
