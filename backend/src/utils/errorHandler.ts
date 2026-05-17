/**
 * Error Handling & Response Formatting Middleware
 * Provides consistent error responses and logging across all routes
 */

import { Request, Response, NextFunction } from 'express';
import { ValidationResult } from './validation';

/**
 * Standard API Response Format
 */
export interface ApiResponse<T = any> {
    success: boolean;
    message: string;
    data?: T | null;
    error?: string | null;
    timestamp: string;
    requestId?: string;
}

/**
 * Error details for logging
 */
export interface ErrorDetails {
    code: string;
    statusCode: number;
    message: string;
    context?: any;
    originalError?: Error;
}

/**
 * ============================================
 * RESPONSE HELPERS
 * ============================================
 */

/**
 * Send success response
 */
export function sendSuccess<T>(
    res: Response,
    data: T,
    message: string = 'Success',
    statusCode: number = 200
): void {
    const response: ApiResponse<T> = {
        success: true,
        message,
        data,
        timestamp: new Date().toISOString()
    };

    res.status(statusCode).json(response);
}

/**
 * Send error response
 */
export function sendError(
    res: Response,
    error: string | Error,
    statusCode: number = 400,
    context?: any
): void {
    const errorMessage = error instanceof Error ? error.message : error;

    const response: ApiResponse = {
        success: false,
        message: 'Error',
        error: errorMessage,
        timestamp: new Date().toISOString()
    };

    if (context) {
        (response as any).context = context;
    }

    res.status(statusCode).json(response);
}

/**
 * Convert ValidationResult to ApiResponse
 */
export function validationResultToResponse<T>(
    res: Response,
    result: ValidationResult,
    successMessage: string = 'Validation successful',
    errorStatusCode: number = 400
): void {
    if (result.isValid) {
        sendSuccess(res, result.data, successMessage, 200);
    } else {
        sendError(res, result.error || 'Validation failed', errorStatusCode, {
            warning: result.warning
        });
    }
}

/**
 * ============================================
 * ERROR HANDLING MIDDLEWARE
 * ============================================
 */

/**
 * Global error handler middleware
 */
export function errorHandler(
    err: any,
    req: Request,
    res: Response,
    next: NextFunction
): void {
    console.error('❌ Error:', {
        timestamp: new Date().toISOString(),
        method: req.method,
        path: req.path,
        error: err.message,
        stack: err.stack
    });

    // Determine status code and message based on error type
    let statusCode = 500;
    let message = 'Internal server error';
    let userMessage = 'An unexpected error occurred. Please try again later.';

    // Handle specific error types
    if (err.code === 'ENOTFOUND') {
        statusCode = 503;
        message = 'Service unavailable';
        userMessage = 'The service is currently unavailable. Please try again later.';
    } else if (err.code === 'ECONNREFUSED') {
        statusCode = 503;
        message = 'Connection refused';
        userMessage = 'Unable to connect to the required service. Please check your configuration.';
    } else if (err.code === 'ETIMEDOUT') {
        statusCode = 504;
        message = 'Request timeout';
        userMessage = 'The request took too long. Please try again with a smaller file or shorter video.';
    } else if (err.statusCode === 401) {
        statusCode = 401;
        message = 'Unauthorized';
        userMessage = 'Invalid credentials or missing authentication.';
    } else if (err.statusCode === 403) {
        statusCode = 403;
        message = 'Forbidden';
        userMessage = 'You do not have permission to access this resource.';
    } else if (err.statusCode === 404) {
        statusCode = 404;
        message = 'Not found';
        userMessage = 'The requested resource was not found.';
    } else if (err.statusCode === 429) {
        statusCode = 429;
        message = 'Rate limit exceeded';
        userMessage = 'Too many requests. Please wait a moment and try again.';
    } else if (err.name === 'ValidationError') {
        statusCode = 400;
        message = 'Validation error';
        userMessage = err.message;
    } else if (err.name === 'SyntaxError') {
        statusCode = 400;
        message = 'Invalid request format';
        userMessage = 'The request body contains invalid JSON.';
    }

    const response: ApiResponse = {
        success: false,
        message: userMessage,
        error: message,
        timestamp: new Date().toISOString()
    };

    // In development, include more details
    if (process.env.NODE_ENV === 'development') {
        (response as any).debug = {
            code: err.code,
            originalMessage: err.message,
            stack: err.stack
        };
    }

    res.status(statusCode).json(response);
}

/**
 * 404 handler middleware
 */
export function notFoundHandler(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const response: ApiResponse = {
        success: false,
        message: 'Endpoint not found',
        error: `No route found for ${req.method} ${req.path}`,
        timestamp: new Date().toISOString()
    };

    res.status(404).json(response);
}

/**
 * ============================================
 * SPECIFIC ERROR MESSAGES
 * ============================================
 */

/**
 * API Key specific errors
 */
export class ApiKeyError extends Error {
    statusCode = 401;
    constructor(service: string, message?: string) {
        super(message || `Invalid or missing API key for ${service}`);
        this.name = 'ApiKeyError';
    }
}

/**
 * Video processing errors
 */
export class VideoProcessingError extends Error {
    statusCode = 400;
    constructor(message: string) {
        super(message);
        this.name = 'VideoProcessingError';
    }
}

/**
 * Download/extraction errors
 */
export class DownloadError extends Error {
    statusCode = 400;
    constructor(message: string) {
        super(message);
        this.name = 'DownloadError';
    }
}

/**
 * Timeout errors
 */
export class TimeoutError extends Error {
    statusCode = 504;
    constructor(message: string = 'Request timeout') {
        super(message);
        this.name = 'TimeoutError';
    }
}

/**
 * ============================================
 * LOGGING UTILITIES
 * ============================================
 */

/**
 * Log successful API call
 */
export function logSuccess(
    endpoint: string,
    action: string,
    details?: any
): void {
    console.log(`✅ ${endpoint}: ${action}`, details ? `| ${JSON.stringify(details)}` : '');
}

/**
 * Log warning
 */
export function logWarning(
    endpoint: string,
    action: string,
    details?: any
): void {
    console.warn(`⚠️  ${endpoint}: ${action}`, details ? `| ${JSON.stringify(details)}` : '');
}

/**
 * Log error
 */
export function logError(
    endpoint: string,
    action: string,
    error: Error | string,
    details?: any
): void {
    const errorMsg = error instanceof Error ? error.message : error;
    console.error(`❌ ${endpoint}: ${action}`, {
        error: errorMsg,
        ...details
    });
}

/**
 * ============================================
 * TIMING UTILITIES
 * ============================================
 */

/**
 * Middleware to track request duration
 */
export function requestTimingMiddleware(
    req: Request,
    res: Response,
    next: NextFunction
): void {
    const startTime = Date.now();

    // Intercept response.send to log after response is sent
    const originalSend = res.send;
    res.send = function (data: any) {
        const duration = Date.now() - startTime;
        const statusCode = res.statusCode;
        const statusEmoji = statusCode >= 400 ? '❌' : statusCode >= 300 ? '⚠️ ' : '✅';

        console.log(
            `${statusEmoji} ${req.method.padEnd(4)} ${req.path.padEnd(30)} - ${statusCode} (${duration}ms)`
        );

        return originalSend.call(this, data);
    };

    next();
}

/**
 * Async route wrapper to catch errors
 */
export function asyncHandler(
    fn: (req: Request, res: Response, next: NextFunction) => Promise<void>
) {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
}
