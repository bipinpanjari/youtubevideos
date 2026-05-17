/* eslint-disable @typescript-eslint/no-unused-vars */
// @ts-nocheck
import puppeteer, { Browser, Page } from 'puppeteer';
import { encryptCredentials, decryptCredentials } from './credentialManager';
import fs from 'fs';
import path from 'path';

export interface VideoExpressCredentials {
    email: string;
    password: string;
}

export interface VideoGenerationJob {
    id: string;
    status: 'pending' | 'generating' | 'completed' | 'failed';
    progress: number;
    videoUrl?: string;
    error?: string;
    prompt: string;
    createdAt: Date;
}

/**
 * VideoExpress.ai Automation Service
 * Handles login, project creation, and video generation via Puppeteer
 */
export class VideoExpressService {
    private browser: Browser | null = null;
    private credentialsPath = path.join(process.cwd(), '.videoexpress-creds');
    private jobs: Map<string, VideoGenerationJob> = new Map();

    /**
     * Initialize browser session
     */
    private async initBrowser(): Promise<Browser> {
        if (!this.browser) {
            this.browser = await puppeteer.launch({
                headless: 'new',
                args: [
                    '--no-sandbox',
                    '--disable-setuid-sandbox',
                    '--disable-blink-features=AutomationControlled'
                ],
                defaultViewport: { width: 1280, height: 720 }
            });
        }
        return this.browser;
    }

    /**
     * Smart wait for selector with retries
     */
    private async waitForSelectorWithRetry(
        page: Page,
        selectors: string | string[],
        timeout: number = 10000
    ): Promise<boolean> {
        const selectorArray = Array.isArray(selectors) ? selectors : [selectors];
        
        for (const selector of selectorArray) {
            try {
                await page.waitForSelector(selector, { timeout });
                return true;
            } catch (e) {
                console.log(`⚠️ Selector not found: ${selector}, trying next...`);
                continue;
            }
        }
        return false;
    }

    /**
     * Fill form field with retries
     */
    private async fillFormField(
        page: Page,
        selectors: string[],
        value: string,
        delay: number = 50
    ): Promise<boolean> {
        for (const selector of selectors) {
            try {
                const element = await page.$(selector);
                if (!element) continue;

                // Clear existing value
                await page.evaluate((sel) => {
                    const el = document.querySelector(sel) as any;
                    if (el) el.value = '';
                }, selector);

                // Type new value
                await page.type(selector, value, { delay });
                console.log(`✅ Filled field: ${selector}`);
                return true;
            } catch (e) {
                console.log(`⚠️ Failed to fill: ${selector}`);
                continue;
            }
        }
        return false;
    }

    /**
     * Take debug screenshot
     */
    private async takeScreenshot(page: Page, jobId: string, name: string): Promise<void> {
        try {
            const filename = `debug-${jobId}-${name}.png`;
            await page.screenshot({ path: filename, fullPage: true });
            console.log(`📸 Screenshot saved: ${filename}`);
        } catch (e) {
            console.log(`⚠️ Failed to take screenshot`);
        }
    }

    /**
     * Save credentials securely
     */
    async saveCredentials(credentials: VideoExpressCredentials): Promise<boolean> {
        try {
            const encrypted = encryptCredentials(JSON.stringify(credentials));
            fs.writeFileSync(this.credentialsPath, encrypted, { mode: 0o600 });
            console.log('✅ VideoExpress.ai credentials saved securely');
            return true;
        } catch (error: any) {
            console.error('❌ Failed to save credentials:', error.message);
            throw new Error(`Failed to save credentials: ${error.message}`);
        }
    }

    /**
     * Load credentials securely
     */
    private async loadCredentials(): Promise<VideoExpressCredentials | null> {
        try {
            if (!fs.existsSync(this.credentialsPath)) {
                return null;
            }
            const encrypted = fs.readFileSync(this.credentialsPath, 'utf8');
            const decrypted = decryptCredentials(encrypted);
            return JSON.parse(decrypted);
        } catch (error: any) {
            console.error('❌ Failed to load credentials:', error.message);
            return null;
        }
    }

    /**
     * Check if credentials are saved
     */
    async isConnected(): Promise<boolean> {
        const creds = await this.loadCredentials();
        return creds !== null;
    }

    /**
     * Remove stored credentials
     */
    async disconnect(): Promise<boolean> {
        try {
            if (fs.existsSync(this.credentialsPath)) {
                fs.unlinkSync(this.credentialsPath);
                console.log('✅ VideoExpress.ai credentials removed');
            }
            return true;
        } catch (error: any) {
            console.error('❌ Failed to disconnect:', error.message);
            throw new Error(`Failed to disconnect: ${error.message}`);
        }
    }

    /**
     * Test connection by logging in
     */
    async testConnection(): Promise<boolean> {
        const browser = await this.initBrowser();
        const credentials = await this.loadCredentials();

        if (!credentials) {
            throw new Error('No credentials found. Please connect first.');
        }

        let page: Page | null = null;
        try {
            page = await browser.newPage();
            
            // Mask automation detection
            await page.evaluateOnNewDocument(() => {
                Object.defineProperty(navigator, 'webdriver', { get: () => false });
            });

            console.log('📍 Navigating to VideoExpress.ai...');
            await page.goto('https://www.videoexpress.ai', { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(2000);

            // Check if already logged in
            const url = page.url();
            if (url.includes('dashboard') || url.includes('videos')) {
                console.log('✅ Already logged in to VideoExpress.ai');
                return true;
            }

            console.log('📍 Navigating to login page...');
            await page.goto('https://www.videoexpress.ai/login', { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(1500);

            await this.takeScreenshot(page, 'test', 'login-page');

            // Try email field with multiple selectors
            const emailSelectors = [
                'input[type="email"]',
                'input[name="email"]',
                'input[placeholder*="mail"]',
                'input[id*="email"]',
                '[data-testid="email-input"]'
            ];

            console.log('📍 Filling email...');
            const emailFilled = await this.fillFormField(page, emailSelectors, credentials.email);
            if (!emailFilled) {
                throw new Error('Could not find or fill email field');
            }

            // Try password field
            const passwordSelectors = [
                'input[type="password"]',
                'input[name="password"]',
                'input[placeholder*="password"]',
                'input[id*="password"]',
                '[data-testid="password-input"]'
            ];

            console.log('📍 Filling password...');
            const passwordFilled = await this.fillFormField(page, passwordSelectors, credentials.password);
            if (!passwordFilled) {
                throw new Error('Could not find or fill password field');
            }

            // Find and click login button
            console.log('📍 Clicking login button...');
            const buttonSelectors = [
                'button[type="submit"]',
                'button:contains("Login")',
                'button:contains("Sign In")',
                '[data-testid="login-button"]',
                'button[class*="submit"]',
                'button[class*="login"]'
            ];

            let clicked = false;
            for (const selector of buttonSelectors) {
                const button = await page.$(selector);
                if (button) {
                    await button.click();
                    console.log(`✅ Clicked login button with selector: ${selector}`);
                    clicked = true;
                    break;
                }
            }

            if (!clicked) {
                // Try finding by text content
                const buttons = await page.$$('button');
                for (const btn of buttons) {
                    const text = await page.evaluate((el) => el.textContent, btn);
                    if (text && (text.toLowerCase().includes('login') || text.toLowerCase().includes('sign in'))) {
                        await btn.click();
                        console.log('✅ Clicked login button by text');
                        clicked = true;
                        break;
                    }
                }
            }

            if (!clicked) {
                throw new Error('Could not find login button');
            }

            // Wait for redirect
            console.log('📍 Waiting for dashboard...');
            try {
                await page.waitForNavigation({ waitUntil: 'networkidle2', timeout: 15000 });
            } catch (e) {
                console.log('⚠️ Navigation timeout, checking page anyway...');
            }

            await page.waitForTimeout(1000);
            await this.takeScreenshot(page, 'test', 'after-login');

            const finalUrl = page.url();
            console.log(`📍 Final URL: ${finalUrl}`);

            const isLoggedIn = !finalUrl.includes('/login') && !finalUrl.includes('/auth');

            if (isLoggedIn) {
                console.log('✅ VideoExpress.ai login successful');
                return true;
            } else {
                throw new Error('Login failed - still on login page');
            }
        } catch (error: any) {
            console.error('❌ Connection test failed:', error.message);
            if (page) await this.takeScreenshot(page, 'test', 'error');
            throw error;
        } finally {
            if (page) {
                await page.close();
            }
        }
    }

    /**
     * Generate video on VideoExpress.ai
     */
    async generateVideo(prompt: string, videoPrompt: string, negativePrompt: string): Promise<VideoGenerationJob> {
        const jobId = `vex-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        const job: VideoGenerationJob = {
            id: jobId,
            status: 'pending',
            progress: 0,
            prompt: videoPrompt,
            createdAt: new Date()
        };

        this.jobs.set(jobId, job);

        // Start generation in background
        this.performGeneration(jobId, videoPrompt, negativePrompt).catch(error => {
            console.error(`Job ${jobId} failed:`, error);
            const j = this.jobs.get(jobId);
            if (j) {
                j.status = 'failed';
                j.error = error.message;
                this.jobs.set(jobId, j);
            }
        });

        return job;
    }

    /**
     * Perform the actual video generation
     */
    private async performGeneration(jobId: string, videoPrompt: string, negativePrompt: string): Promise<void> {
        const browser = await this.initBrowser();
        const credentials = await this.loadCredentials();

        if (!credentials) {
            throw new Error('No credentials found');
        }

        let page: Page | null = null;
        try {
            page = await browser.newPage();
            
            // Mask automation detection
            await page.evaluateOnNewDocument(() => {
                (window as any).navigator = (window as any).navigator || {};
                Object.defineProperty((window as any).navigator, 'webdriver', { get: () => false });
            });

            const job = this.jobs.get(jobId)!;
            job.status = 'generating';
            job.progress = 10;
            this.jobs.set(jobId, job);

            console.log(`🎬 Starting video generation for job ${jobId}...`);
            console.log(`📝 Prompt: ${videoPrompt.substring(0, 100)}...`);

            // Step 1: Navigate to dashboard
            console.log(`📍 [10%] Navigating to VideoExpress dashboard...`);
            await page.goto('https://www.videoexpress.ai/dashboard', { waitUntil: 'domcontentloaded', timeout: 30000 });
            await page.waitForTimeout(2000);

            job.progress = 20;
            this.jobs.set(jobId, job);

            // Step 2: Check if logged in, login if needed
            const currentUrl = page.url();
            if (currentUrl.includes('/login') || currentUrl.includes('/auth')) {
                console.log(`📍 [20%] Not logged in, logging in...`);
                
                await this.fillFormField(
                    page,
                    ['input[type="email"]', 'input[name="email"]'],
                    credentials.email
                );

                await this.fillFormField(
                    page,
                    ['input[type="password"]', 'input[name="password"]'],
                    credentials.password
                );

                // Click login
                const buttons = await page.$$('button');
                for (const btn of buttons) {
                    const text = await page.evaluate((el) => el.textContent, btn);
                    if (text && text.toLowerCase().includes('login')) {
                        await btn.click();
                        break;
                    }
                }

                try {
                    await page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 15000 });
                } catch (e) {
                    console.log('⚠️ Navigation timeout');
                }

                await page.waitForTimeout(1500);
            }

            job.progress = 35;
            this.jobs.set(jobId, job);

            // Step 3: Find create video button and click it
            console.log(`📍 [35%] Looking for create video button...`);
            await this.takeScreenshot(page, jobId, 'dashboard');

            let createBtnClicked = false;
            const possibleButtons = [
                { selector: 'button[class*="create"]', text: 'Create' },
                { selector: 'button[class*="new"]', text: 'New' },
                { selector: '[data-testid="create-btn"]', text: 'Create' },
                { selector: 'button', text: 'Create Video' }
            ];

            for (const btnInfo of possibleButtons) {
                const btn = await page.$(btnInfo.selector);
                if (btn) {
                    const btnText = await page.evaluate((el) => el?.textContent || '', btn);
                    if (btnText.toLowerCase().includes(btnInfo.text.toLowerCase())) {
                        await btn.click();
                        console.log(`✅ Clicked ${btnInfo.text} button`);
                        createBtnClicked = true;
                        await page.waitForTimeout(1500);
                        break;
                    }
                }
            }

            if (!createBtnClicked) {
                // Try clicking by finding all buttons and looking for create
                const allButtons = await page.$$('button');
                for (const btn of allButtons) {
                    const text = await page.evaluate((el) => el.textContent, btn);
                    if (text && (text.toLowerCase().includes('create') || text.toLowerCase().includes('new') || text.toLowerCase().includes('video'))) {
                        await btn.click();
                        console.log(`✅ Clicked button: ${text}`);
                        createBtnClicked = true;
                        await page.waitForTimeout(1500);
                        break;
                    }
                }
            }

            job.progress = 50;
            this.jobs.set(jobId, job);

            // Step 4: Find prompt input and fill it
            console.log(`📍 [50%] Finding prompt input field...`);
            await this.takeScreenshot(page, jobId, 'create-dialog');

            const promptSelectors = [
                'textarea[placeholder*="prompt"]',
                'textarea[placeholder*="describe"]',
                'input[placeholder*="prompt"]',
                'textarea',
                '[data-testid="prompt-input"]',
                '.prompt-input'
            ];

            let promptFilled = false;
            for (const selector of promptSelectors) {
                const field = await page.$(selector);
                if (field) {
                    await field.click();
                    await field.type(videoPrompt, { delay: 10 });
                    console.log(`✅ Filled prompt field with selector: ${selector}`);
                    promptFilled = true;
                    break;
                }
            }

            if (!promptFilled) {
                throw new Error('Could not find prompt input field');
            }

            job.progress = 65;
            this.jobs.set(jobId, job);

            // Step 5: Submit/Generate
            console.log(`📍 [65%] Submitting prompt for generation...`);
            await this.takeScreenshot(page, jobId, 'prompt-filled');

            let generateClicked = false;
            const generateBtnSelectors = [
                'button[type="submit"]',
                'button[class*="generate"]',
                'button[class*="submit"]',
                '[data-testid="generate-btn"]'
            ];

            for (const selector of generateBtnSelectors) {
                const btn = await page.$(selector);
                if (btn) {
                    const btnText = await page.evaluate((el) => el?.textContent || '', btn);
                    if (btnText.toLowerCase().includes('generate') || btnText.toLowerCase().includes('create') || btnText.toLowerCase().includes('submit')) {
                        await btn.click();
                        console.log(`✅ Clicked generate button`);
                        generateClicked = true;
                        break;
                    }
                }
            }

            if (!generateClicked) {
                const allButtons = await page.$$('button');
                for (const btn of allButtons) {
                    const text = await page.evaluate((el) => el.textContent, btn);
                    if (text && (text.toLowerCase().includes('generate') || text.toLowerCase().includes('create'))) {
                        await btn.click();
                        console.log(`✅ Clicked button: ${text}`);
                        generateClicked = true;
                        break;
                    }
                }
            }

            if (!generateClicked) {
                throw new Error('Could not find or click generate button');
            }

            job.progress = 75;
            this.jobs.set(jobId, job);

            // Step 6: Wait for video generation
            console.log(`📍 [75%] Waiting for video generation...`);
            const maxWaitTime = 10 * 60 * 1000; // 10 minutes
            const startTime = Date.now();
            let lastProgress = 75;

            while (Date.now() - startTime < maxWaitTime) {
                await page.waitForTimeout(3000);

                // Check for video player or completion indicators
                const videoPlayer = await page.$('video');
                const downloadBtn = await page.$('button:contains("Download")');
                const completedMsg = await page.evaluate(() => {
                    const elems = Array.from((document as any).querySelectorAll('*'));
                    return elems.some((el: any) => 
                        el.textContent?.toLowerCase().includes('complete') ||
                        el.textContent?.toLowerCase().includes('ready') ||
                        el.textContent?.toLowerCase().includes('success')
                    );
                });

                if (videoPlayer || downloadBtn || completedMsg) {
                    console.log(`✅ Video generation completed!`);
                    job.progress = 95;
                    this.jobs.set(jobId, job);

                    // Try to extract video URL
                    try {
                        await this.takeScreenshot(page, jobId, 'completed');
                        
                        const videoUrl = await page.evaluate(() => {
                            const video = (document as any).querySelector('video');
                            if (video) {
                                return video.src || ((video.querySelectorAll('source')[0] as any)?.src);
                            }
                            // Try to find download link
                            const links = Array.from((document as any).querySelectorAll('a'));
                            const downloadLink = (links as any[]).find((l: any) => l.textContent.toLowerCase().includes('download'));
                            if (downloadLink) return (downloadLink as any).href;
                            return null;
                        });

                        if (videoUrl) {
                            job.videoUrl = videoUrl;
                            console.log(`📹 Video URL: ${videoUrl}`);
                        }
                    } catch (e) {
                        console.log('⚠️ Could not extract video URL, but generation appears complete');
                    }

                    job.status = 'completed';
                    job.progress = 100;
                    this.jobs.set(jobId, job);
                    console.log(`✅ Job ${jobId} completed successfully`);
                    return;
                }

                // Update progress gradually
                lastProgress = Math.min(90, lastProgress + 1);
                job.progress = lastProgress;
                this.jobs.set(jobId, job);

                const elapsed = Math.round((Date.now() - startTime) / 1000);
                console.log(`⏳ Generation in progress... [${elapsed}s elapsed, progress: ${lastProgress}%]`);
            }

            throw new Error(`Video generation timeout (exceeded ${maxWaitTime / 60000} minutes)`);
        } catch (error: any) {
            console.error(`❌ Video generation failed for job ${jobId}:`, error.message);
            if (page) await this.takeScreenshot(page, jobId, 'error');
            throw error;
        } finally {
            if (page) {
                await page.close();
            }
        }
    }

    /**
     * Get job status
     */
    getJobStatus(jobId: string): VideoGenerationJob | undefined {
        return this.jobs.get(jobId);
    }

    /**
     * Close browser
     */
    async closeBrowser(): Promise<void> {
        if (this.browser) {
            await this.browser.close();
            this.browser = null;
        }
    }
}

// Singleton instance
export const videoExpressService = new VideoExpressService();
