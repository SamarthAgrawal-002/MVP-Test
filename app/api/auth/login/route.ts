import { NextRequest } from 'next/server';
import { ApiErrors } from '@/lib/apiResponse';

/**
 * POST /api/auth/login
 * 
 * DEPRECATED: This endpoint has been disabled for security reasons.
 * Password verification is now handled client-side using Firebase SDK.
 * 
 * Please use the client-side login flow in contexts/AuthContext.tsx.
 */
export async function POST(request: NextRequest) {
  return ApiErrors.INVALID_INPUT('Backend login is disabled. Please use client-side authentication.');
}
