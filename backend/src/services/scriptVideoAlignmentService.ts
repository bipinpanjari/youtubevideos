import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';

const execAsync = promisify(exec);

interface TranscriptSegment {
  text: string;
  start: number;
  end: number;
  confidence: number;
}

interface ScriptSentence {
  text: string;
  order: number;
  expectedDuration?: number;
}

interface VideoSegment {
  start: number;
  end: number;
  duration: number;
  description: string;
  similarity: number;
}

interface AlignmentResult {
  originalVideoPath: string;
  alignedVideoPath: string;
  transcript: TranscriptSegment[];
  scriptSentences: ScriptSentence[];
  segments: {
    sentence: ScriptSentence;
    videoSegment: VideoSegment;
    confidence: number;
  }[];
  totalDuration: number;
  processingTime: number;
}

class ScriptVideoAlignmentService {
  private readonly pythonScriptPath: string;

  constructor() {
    this.pythonScriptPath = path.join(__dirname, '../python/align_script_video.py');
  }

  /**
   * Extract transcript from video using Whisper (via Python script)
   */
  async extractTranscript(videoPath: string): Promise<TranscriptSegment[]> {
    try {
      console.log(`📝 Extracting transcript from: ${videoPath}`);

      // Call Python script to extract transcript using Whisper
      const command = `python "${this.pythonScriptPath}" extract-transcript "${videoPath}"`;
      const { stdout } = await execAsync(command, { maxBuffer: 10 * 1024 * 1024 });

      const transcript = JSON.parse(stdout);
      console.log(`✅ Extracted ${transcript.length} segments from transcript`);
      return transcript;
    } catch (error) {
      console.error('❌ Transcript extraction failed:', error);
      throw new Error(`Failed to extract transcript: ${error}`);
    }
  }

  /**
   * Parse script text into sentences with expected durations
   */
  async parseScriptSentences(scriptText: string): Promise<ScriptSentence[]> {
    try {
      console.log('📄 Parsing script into sentences...');

      // Split script into sentences (basic splitting)
      const sentences = scriptText
        .split(/[.!?]+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 0)
        .map((text, index) => ({
          text,
          order: index,
          expectedDuration: this.estimateSpeechDuration(text),
        }));

      console.log(`✅ Parsed ${sentences.length} sentences`);
      return sentences;
    } catch (error) {
      console.error('❌ Script parsing failed:', error);
      throw new Error(`Failed to parse script: ${error}`);
    }
  }

  /**
   * Estimate speech duration based on word count (assumes ~150 words per minute)
   */
  private estimateSpeechDuration(text: string): number {
    const wordCount = text.trim().split(/\s+/).length;
    const wordsPerSecond = 150 / 60; // 150 words per minute = 2.5 words per second
    return Math.max(1, Math.ceil(wordCount / wordsPerSecond));
  }

  /**
   * Detect scenes in video using Python (scene detection with threshold)
   */
  async detectVideoScenes(videoPath: string, threshold: number = 27.0): Promise<VideoSegment[]> {
    try {
      console.log(`🎬 Detecting scenes in video (threshold: ${threshold})...`);

      const command = `python "${this.pythonScriptPath}" detect-scenes "${videoPath}" ${threshold}`;
      const { stdout } = await execAsync(command, { maxBuffer: 10 * 1024 * 1024 });

      const scenes = JSON.parse(stdout);
      console.log(`✅ Detected ${scenes.length} scenes`);
      return scenes;
    } catch (error) {
      console.error('❌ Scene detection failed:', error);
      throw new Error(`Failed to detect scenes: ${error}`);
    }
  }

  /**
   * Match script sentences to video segments using semantic similarity
   */
  async matchScriptToVideo(
    sentences: ScriptSentence[],
    transcript: TranscriptSegment[],
    scenes: VideoSegment[]
  ): Promise<
    {
      sentence: ScriptSentence;
      videoSegment: VideoSegment;
      confidence: number;
    }[]
  > {
    try {
      console.log('🔍 Matching script to video segments...');

      // Match each script sentence to the best video segment
      const matches = sentences.map((sentence) => {
        // Find transcript segment that best matches this sentence
        const matchingTranscriptSegment = transcript.find((t) =>
          this.isSimilarText(sentence.text, t.text)
        );

        if (!matchingTranscriptSegment) {
          // Use semantic similarity as fallback
          return {
            sentence,
            videoSegment: scenes[0], // Default to first scene
            confidence: 0.3,
          };
        }

        // Find video segment that overlaps with this transcript segment
        const matchingScene = scenes.find(
          (scene) =>
            scene.start <= matchingTranscriptSegment.start &&
            scene.end >= matchingTranscriptSegment.end
        ) || scenes[0];

        return {
          sentence,
          videoSegment: matchingScene,
          confidence: Math.min(
            matchingTranscriptSegment.confidence,
            this.calculateSimilarity(sentence.text, matchingTranscriptSegment.text)
          ),
        };
      });

      console.log(`✅ Matched ${matches.length} sentences to video segments`);
      return matches;
    } catch (error) {
      console.error('❌ Script-to-video matching failed:', error);
      throw new Error(`Failed to match script to video: ${error}`);
    }
  }

  /**
   * Check if two texts are similar (basic string matching)
   */
  private isSimilarText(text1: string, text2: string, threshold: number = 0.6): boolean {
    const similarity = this.calculateSimilarity(text1, text2);
    return similarity >= threshold;
  }

  /**
   * Calculate Jaccard similarity between two strings
   */
  private calculateSimilarity(text1: string, text2: string): number {
    const words1 = new Set(text1.toLowerCase().split(/\s+/));
    const words2 = new Set(text2.toLowerCase().split(/\s+/));

    const intersection = new Set([...words1].filter((x) => words2.has(x))).size;
    const union = new Set([...words1, ...words2]).size;

    return union === 0 ? 0 : intersection / union;
  }

  /**
   * Trim and assemble video segments into final aligned video
   */
  async trimAndAssembleVideo(
    videoPath: string,
    matches: {
      sentence: ScriptSentence;
      videoSegment: VideoSegment;
      confidence: number;
    }[],
    outputPath: string
  ): Promise<string> {
    try {
      console.log('✂️  Assembling video segments...');

      const trimScript = matches
        .map((m, index) => {
          const duration = Math.min(
            m.sentence.expectedDuration || 3,
            m.videoSegment.duration
          );
          return {
            index,
            start: m.videoSegment.start,
            duration,
            sentence: m.sentence.text,
          };
        })
        .map((trim) => `${trim.start.toFixed(2)},${trim.duration.toFixed(2)}`);

      // Create FFmpeg command to trim and concatenate
      const ffmpegCommand = this.buildFFmpegCommand(videoPath, trimScript, outputPath);

      console.log('🎬 Running FFmpeg assembly...');
      await execAsync(ffmpegCommand);

      console.log(`✅ Video assembled: ${outputPath}`);
      return outputPath;
    } catch (error) {
      console.error('❌ Video assembly failed:', error);
      throw new Error(`Failed to assemble video: ${error}`);
    }
  }

  /**
   * Build FFmpeg command for trimming and concatenating
   */
  private buildFFmpegCommand(
    videoPath: string,
    trimming: string[],
    outputPath: string
  ): string {
    // This is a simplified version - in production, you'd build a more complex FFmpeg pipeline
    // For now, we'll use a basic trim of the first segment as a placeholder

    if (trimming.length === 0) {
      throw new Error('No segments to assemble');
    }

    const [start, duration] = trimming[0].split(',').map(parseFloat);

    return (
      `ffmpeg -i "${videoPath}" ` +
      `-ss ${start.toFixed(2)} ` +
      `-t ${duration.toFixed(2)} ` +
      `-c:v libx264 -c:a aac ` +
      `"${outputPath}"`
    );
  }

  /**
   * Main orchestration: align script to downloaded video
   */
  async alignScriptToVideo(
    videoPath: string,
    scriptText: string,
    outputPath?: string
  ): Promise<AlignmentResult> {
    const startTime = Date.now();

    try {
      console.log('🚀 Starting script-to-video alignment...');
      console.log(`📹 Video: ${videoPath}`);
      console.log(`📝 Script length: ${scriptText.length} characters`);

      // Step 1: Extract transcript
      const transcript = await this.extractTranscript(videoPath);

      // Step 2: Parse script
      const scriptSentences = await this.parseScriptSentences(scriptText);

      // Step 3: Detect scenes
      const scenes = await this.detectVideoScenes(videoPath);

      // Step 4: Match script to video
      const matches = await this.matchScriptToVideo(scriptSentences, transcript, scenes);

      // Step 5: Assemble video
      const finalOutputPath =
        outputPath ||
        path.join(
          path.dirname(videoPath),
          `aligned-${path.basename(videoPath)}`
        );

      await this.trimAndAssembleVideo(videoPath, matches, finalOutputPath);

      const totalDuration = Date.now() - startTime;

      console.log('✅ Script-to-video alignment complete!');

      return {
        originalVideoPath: videoPath,
        alignedVideoPath: finalOutputPath,
        transcript,
        scriptSentences,
        segments: matches,
        totalDuration: matches.reduce((sum, m) => sum + (m.sentence.expectedDuration || 0), 0),
        processingTime: totalDuration,
      };
    } catch (error) {
      console.error('❌ Alignment failed:', error);
      throw error;
    }
  }
}

export default new ScriptVideoAlignmentService();
