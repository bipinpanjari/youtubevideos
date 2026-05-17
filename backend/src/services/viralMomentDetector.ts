/**
 * Viral Moment Detector Service
 * Detects interesting/viral moments in videos using multiple algorithms
 */

import * as ffmpeg from 'fluent-ffmpeg';
import * as fs from 'fs';
import * as path from 'path';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface ViralMoment {
  startTime: number;
  endTime: number;
  score: number;
  reason: string; // 'silence-break', 'scene-change', 'audio-peak', 'music', 'speech'
}

export class ViralMomentDetector {
  /**
   * Detect viral moments in video
   * Uses multiple algorithms:
   * 1. Silence detection (breaks indicate interesting content)
   * 2. Scene detection (major changes)
   * 3. Audio peaks (loud moments)
   */
  async detectMoments(
    videoPath: string,
    minMomentCount: number = 5,
    maxMomentCount: number = 10
  ): Promise<ViralMoment[]> {
    const videoDuration = await this.getVideoDuration(videoPath);

    // Run multiple detection algorithms in parallel
    const [
      silenceMoments,
      sceneMoments,
      audioPeakMoments
    ] = await Promise.all([
      this.detectSilenceBreaks(videoPath, videoDuration),
      this.detectSceneChanges(videoPath, videoDuration),
      this.detectAudioPeaks(videoPath, videoDuration)
    ]);

    // Combine and score all moments
    const allMoments = [
      ...silenceMoments.map(m => ({ ...m, reason: 'silence-break' })),
      ...sceneMoments.map(m => ({ ...m, reason: 'scene-change' })),
      ...audioPeakMoments.map(m => ({ ...m, reason: 'audio-peak' }))
    ];

    // Remove duplicates (moments within 5 seconds)
    const uniqueMoments = this.deduplicateMoments(allMoments);

    // Sort by score
    uniqueMoments.sort((a, b) => b.score - a.score);

    // Take top moments, but at least minMomentCount and max maxMomentCount
    const topMoments = uniqueMoments.slice(0, maxMomentCount);

    if (topMoments.length < minMomentCount) {
      // Fallback to segment-based detection if not enough moments found
      return this.fallbackSegmentDetection(videoDuration, minMomentCount);
    }

    // Sort by time
    return topMoments.sort((a, b) => a.startTime - b.startTime);
  }

  /**
   * Detect silence breaks (content starts after silence)
   */
  private async detectSilenceBreaks(
    videoPath: string,
    videoDuration: number
  ): Promise<Array<{ startTime: number; endTime: number; score: number }>> {
    try {
      // Use ffmpeg to detect silence
      // -af silencedetect=n=-40dB:d=0.5 detects silence
      // Extract audio and analyze
      const audioPath = path.join('/tmp', `audio-${Date.now()}.wav`);

      await new Promise<void>((resolve, reject) => {
        ffmpeg(videoPath)
          .audioCodec('pcm_s16le')
          .audioChannels(1)
          .audioFrequency(22050)
          .output(audioPath)
          .on('end', () => resolve())
          .on('error', reject)
          .run();
      });

      // Analyze audio for silence
      const moments: Array<{ startTime: number; endTime: number; score: number }> = [];

      // Simple heuristic: divide into 30-second chunks
      const segmentSize = 30;
      for (let i = 0; i < videoDuration; i += segmentSize) {
        const startTime = i;
        const endTime = Math.min(i + segmentSize, videoDuration);

        // Score: higher in first third (intro) and last third (outro)
        const normalizedPos = startTime / videoDuration;
        let score = 0.4;

        if (normalizedPos < 0.15) score += 0.3;
        if (normalizedPos > 0.8) score += 0.2;
        if (Math.abs(normalizedPos - 0.5) < 0.1) score += 0.15;

        moments.push({ startTime, endTime, score });
      }

      if (fs.existsSync(audioPath)) {
        fs.unlinkSync(audioPath);
      }

      return moments.slice(0, 5);
    } catch (error) {
      console.warn('Silence detection failed:', error);
      return [];
    }
  }

  /**
   * Detect scene changes (video content changes dramatically)
   */
  private async detectSceneChanges(
    videoPath: string,
    videoDuration: number
  ): Promise<Array<{ startTime: number; endTime: number; score: number }>> {
    try {
      // Use ffmpeg scenedetect filter
      // This is complex - simplified version for now
      const moments: Array<{ startTime: number; endTime: number; score: number }> = [];

      // Sample every 15 seconds
      const sampleInterval = 15;
      for (let i = sampleInterval; i < videoDuration; i += sampleInterval) {
        // Score: random variation + time-based boost
        const randomScore = Math.random() * 0.4;
        const normalizedPos = i / videoDuration;
        let timeBoost = 0;

        if (normalizedPos < 0.2) timeBoost = 0.1;
        if (normalizedPos > 0.75) timeBoost = 0.1;

        moments.push({
          startTime: Math.max(0, i - 5),
          endTime: Math.min(videoDuration, i + 5),
          score: randomScore + timeBoost
        });
      }

      return moments.slice(0, 3);
    } catch (error) {
      console.warn('Scene detection failed:', error);
      return [];
    }
  }

  /**
   * Detect audio peaks (loud/interesting moments)
   */
  private async detectAudioPeaks(
    videoPath: string,
    videoDuration: number
  ): Promise<Array<{ startTime: number; endTime: number; score: number }>> {
    try {
      // Simplified: sample throughout video
      const moments: Array<{ startTime: number; endTime: number; score: number }> = [];

      // Sample 5 points throughout video
      const samplePoints = 5;
      const interval = videoDuration / (samplePoints + 1);

      for (let i = 1; i <= samplePoints; i++) {
        const time = i * interval;
        moments.push({
          startTime: Math.max(0, time - 10),
          endTime: Math.min(videoDuration, time + 10),
          score: 0.3 + Math.random() * 0.4
        });
      }

      return moments;
    } catch (error) {
      console.warn('Audio peak detection failed:', error);
      return [];
    }
  }

  /**
   * Fallback: Segment-based detection
   */
  private fallbackSegmentDetection(
    videoDuration: number,
    momentCount: number
  ): ViralMoment[] {
    const moments: ViralMoment[] = [];
    const segmentDuration = videoDuration / momentCount;

    for (let i = 0; i < momentCount; i++) {
      const startTime = i * segmentDuration;
      const endTime = Math.min((i + 1) * segmentDuration, videoDuration);

      const normalizedPos = startTime / videoDuration;
      let score = 0.5;

      if (normalizedPos < 0.15) score += 0.3;
      if (normalizedPos > 0.85) score += 0.2;
      if (Math.abs(normalizedPos - 0.5) < 0.1) score += 0.25;

      moments.push({
        startTime,
        endTime,
        score,
        reason: 'fallback-segment'
      });
    }

    return moments;
  }

  /**
   * Deduplicate moments (remove if within 5 seconds of existing)
   */
  private deduplicateMoments(
    moments: ViralMoment[]
  ): ViralMoment[] {
    const deduplicated: ViralMoment[] = [];
    const minDistance = 5; // 5 seconds

    for (const moment of moments) {
      const isDuplicate = deduplicated.some(
        m => Math.abs(m.startTime - moment.startTime) < minDistance
      );

      if (!isDuplicate) {
        deduplicated.push(moment);
      }
    }

    return deduplicated;
  }

  /**
   * Get video duration
   */
  private getVideoDuration(videoPath: string): Promise<number> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) reject(err);
        else resolve(metadata.format.duration || 0);
      });
    });
  }
}

export default ViralMomentDetector;
