import { NextRequest } from 'next/server';
import { verifyAuth } from '@/lib/auth';
import { successResponse, ApiErrors } from '@/lib/apiResponse';

export const dynamic = 'force-dynamic';

/**
 * GET /api/auth/me
 * Get current user profile
 * Requires Bearer token
 */
export async function GET(request: NextRequest) {
    const authResult = await verifyAuth(request);

    if (!authResult.authenticated) {
        return ApiErrors.UNAUTHORIZED('Invalid or expired token');
    }

    return successResponse({
        user: authResult.user,
    });
}
