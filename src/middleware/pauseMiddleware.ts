import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware to check pause status and block requests if necessary
 * This runs on the edge, so we check headers set by the client
 */
export function pauseMiddleware(request: NextRequest) {
  // Check if the request has a pause bypass header (for admin)
  const bypassHeader = request.headers.get('x-pause-bypass');
  
  if (bypassHeader === 'true') {
    return NextResponse.next();
  }

  // For API routes, check if they should be blocked
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Check localStorage on client side via cookie
    const pauseState = request.cookies.get('pause-state')?.value;
    
    if (pauseState) {
      try {
        const state = JSON.parse(pauseState);
        
        if (state.isPaused && state.pausedScopes.includes('all')) {
          return NextResponse.json(
            {
              error: 'Service Unavailable',
              message: state.reason || 'System is currently paused for maintenance',
              pausedScopes: state.pausedScopes,
              estimatedResumeAt: state.estimatedResumeAt,
            },
            { status: 503 }
          );
        }

        // Check specific API scopes
        if (request.nextUrl.pathname.startsWith('/api/tips') && 
            state.pausedScopes.includes('tips')) {
          return NextResponse.json(
            {
              error: 'Service Unavailable',
              message: 'Tip transactions are currently paused',
            },
            { status: 503 }
          );
        }

        if (request.nextUrl.pathname.startsWith('/api/auth') && 
            state.pausedScopes.includes('auth')) {
          return NextResponse.json(
            {
              error: 'Service Unavailable',
              message: 'Authentication is currently paused',
            },
            { status: 503 }
          );
        }

        if (request.nextUrl.pathname.startsWith('/api/payments') && 
            state.pausedScopes.includes('payments')) {
          return NextResponse.json(
            {
              error: 'Service Unavailable',
              message: 'Payment processing is currently paused',
            },
            { status: 503 }
          );
        }
      } catch (error) {
        console.error('Error parsing pause state:', error);
      }
    }
  }

  return NextResponse.next();
}
