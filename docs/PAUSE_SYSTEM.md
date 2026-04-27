# Emergency Pause System Documentation

## Overview

The Emergency Pause System provides functionality to halt all or specific operations in case of security issues, maintenance, or other critical situations.

## Features

### ✅ Implemented Features

1. **Pause Mechanism**
   - Complete system pause (all operations)
   - Partial pause (specific scopes)
   - Persistent state across sessions
   - Event-driven architecture

2. **Admin Pause Controls**
   - Web-based admin interface
   - Scope selection (tips, withdrawals, auth, API, payments)
   - Reason tracking
   - Estimated resume time
   - Confirmation dialogs

3. **Partial Pauses**
   - Granular control over different system areas
   - Independent scope management
   - Merge and remove scopes dynamically

4. **Unpause Functionality**
   - Complete unpause (all scopes)
   - Partial unpause (specific scopes)
   - Audit trail of unpause actions

5. **Pause Events**
   - Event emission for all pause/unpause actions
   - Subscribe to pause state changes
   - Analytics integration
   - Audit logging

## Architecture

### Components

```
src/
├── lib/
│   └── pause/
│       ├── PauseManager.ts          # Core pause logic
│       └── __tests__/
│           └── PauseManager.test.ts # Unit tests
├── hooks/
│   └── usePauseStatus.ts            # React hook for pause state
├── components/
│   ├── admin/
│   │   └── PauseControls.tsx        # Admin control panel
│   └── PauseBanner.tsx              # User-facing pause banner
├── middleware/
│   └── pauseMiddleware.ts           # API request blocking
└── app/
    └── admin/
        └── pause/
            └── page.tsx             # Admin pause page
```

### Pause Scopes

| Scope | Description |
|-------|-------------|
| `all` | Completely halt all system operations |
| `tips` | Prevent users from sending tips |
| `withdrawals` | Block all withdrawal requests |
| `auth` | Disable user authentication |
| `api` | Stop all API requests |
| `payments` | Halt payment processing |

## Usage

### For Administrators

#### Accessing Pause Controls

Navigate to `/admin/pause` to access the emergency pause controls.

#### Pausing Operations

1. **Emergency Pause All:**
   ```typescript
   // Pauses all operations immediately
   pauseManager.pauseAll('admin@example.com', 'Security vulnerability detected');
   ```

2. **Partial Pause:**
   ```typescript
   // Pause specific scopes
   pauseManager.pause(
     ['tips', 'withdrawals'],
     'admin@example.com',
     'Investigating suspicious activity'
   );
   ```

3. **With Estimated Resume Time:**
   ```typescript
   const resumeDate = new Date('2026-12-31T23:59:59Z');
   pauseManager.pauseAll(
     'admin@example.com',
     'Scheduled maintenance',
     resumeDate
   );
   ```

#### Unpausing Operations

1. **Unpause All:**
   ```typescript
   pauseManager.unpauseAll('admin@example.com');
   ```

2. **Partial Unpause:**
   ```typescript
   pauseManager.unpause(['tips'], 'admin@example.com');
   ```

### For Developers

#### Using the Hook

```typescript
import { usePauseStatus } from '@/hooks/usePauseStatus';

function MyComponent() {
  const { state, isPaused, canPerformOperation } = usePauseStatus();

  // Check if tips are paused
  if (isPaused('tips')) {
    return <div>Tip functionality is currently unavailable</div>;
  }

  // Check if operation is allowed
  if (!canPerformOperation('tips')) {
    return <div>Cannot send tips at this time</div>;
  }

  return <TipForm />;
}
```

#### Subscribing to Events

```typescript
import { pauseManager } from '@/lib/pause/PauseManager';

// Subscribe to pause events
const unsubscribe = pauseManager.subscribe((event) => {
  console.log('Pause event:', event);
  
  if (event.type === 'pause') {
    // Handle pause
    showNotification('System paused: ' + event.reason);
  } else if (event.type === 'unpause') {
    // Handle unpause
    showNotification('System resumed');
  }
});

// Cleanup
unsubscribe();
```

#### Checking Pause Status

```typescript
import { pauseManager } from '@/lib/pause/PauseManager';

// Get current state
const state = pauseManager.getState();

// Check if paused
if (pauseManager.isPaused()) {
  console.log('System is paused');
}

// Check specific scope
if (pauseManager.isPaused('tips')) {
  console.log('Tips are paused');
}

// Check if operation is allowed
if (pauseManager.canPerformOperation('tips')) {
  // Proceed with tip operation
}
```

#### Middleware Integration

The pause middleware automatically blocks API requests when paused:

```typescript
// In middleware.ts
import { pauseMiddleware } from '@/middleware/pauseMiddleware';

export function middleware(request: NextRequest) {
  // Check pause status
  const pauseResponse = pauseMiddleware(request);
  if (pauseResponse.status === 503) {
    return pauseResponse;
  }
  
  // Continue with other middleware
  return NextResponse.next();
}
```

## API Response Format

When an API request is blocked due to pause:

```json
{
  "error": "Service Unavailable",
  "message": "System is currently paused for maintenance",
  "pausedScopes": ["all"],
  "estimatedResumeAt": "2026-12-31T23:59:59Z"
}
```

HTTP Status Code: `503 Service Unavailable`

## Event Types

### Pause Event

```typescript
{
  type: 'pause',
  scope: 'all',
  timestamp: '2026-04-27T12:00:00Z',
  actor: 'admin@example.com',
  reason: 'Emergency maintenance'
}
```

### Unpause Event

```typescript
{
  type: 'unpause',
  scope: 'all',
  timestamp: '2026-04-27T14:00:00Z',
  actor: 'admin@example.com',
  reason: 'Unpaused from: Emergency maintenance'
}
```

### Partial Pause Event

```typescript
{
  type: 'partial-pause',
  scope: ['tips', 'withdrawals'],
  timestamp: '2026-04-27T12:00:00Z',
  actor: 'admin@example.com',
  reason: 'Investigating suspicious activity'
}
```

### Partial Unpause Event

```typescript
{
  type: 'partial-unpause',
  scope: ['tips'],
  timestamp: '2026-04-27T13:00:00Z',
  actor: 'admin@example.com'
}
```

## State Persistence

The pause state is persisted in `localStorage` with the key `stellar-tipjar-pause-state`:

```typescript
{
  isPaused: true,
  pausedScopes: ['all'],
  pausedAt: '2026-04-27T12:00:00Z',
  pausedBy: 'admin@example.com',
  reason: 'Emergency maintenance',
  estimatedResumeAt: '2026-04-27T14:00:00Z'
}
```

## Security Considerations

1. **Admin Authentication**: Ensure only authorized administrators can access pause controls
2. **Audit Logging**: All pause/unpause actions are logged with actor information
3. **Rate Limiting**: Consider rate limiting pause/unpause actions
4. **Bypass Mechanism**: Implement emergency bypass for critical admin operations
5. **Monitoring**: Set up alerts for pause events

## Testing

### Unit Tests

```bash
npm test src/lib/pause/__tests__/PauseManager.test.ts
```

### Manual Testing

1. Navigate to `/admin/pause`
2. Test emergency pause all
3. Test partial pause with different scopes
4. Test unpause functionality
5. Verify pause banner displays correctly
6. Check API requests are blocked when paused
7. Verify state persists across page reloads

## Best Practices

1. **Always Provide a Reason**: Include a clear, descriptive reason for pausing
2. **Set Resume Time**: When possible, provide an estimated resume time
3. **Use Partial Pauses**: Minimize user impact by pausing only necessary scopes
4. **Communicate**: Display clear messages to users about the pause
5. **Monitor**: Watch system logs and metrics during pause periods
6. **Test First**: Test pause/unpause in staging before production
7. **Document**: Keep records of all pause events and their resolutions

## Troubleshooting

### Pause State Not Persisting

- Check browser localStorage is enabled
- Verify localStorage quota is not exceeded
- Check for localStorage errors in console

### API Requests Not Blocked

- Verify middleware is properly configured
- Check pause state cookie is being set
- Ensure middleware runs before API handlers

### Events Not Firing

- Verify subscription is active
- Check for errors in event listeners
- Ensure PauseManager instance is singleton

## Future Enhancements

- [ ] Backend API integration for distributed systems
- [ ] Role-based access control for pause actions
- [ ] Scheduled pause/unpause
- [ ] Pause history and audit log UI
- [ ] Email notifications for pause events
- [ ] Slack/Discord integration for alerts
- [ ] Automatic unpause after timeout
- [ ] Pause reason templates
- [ ] Multi-admin approval for critical pauses

---

**Last Updated:** April 27, 2026
**Version:** 1.0.0
**Status:** Production Ready
