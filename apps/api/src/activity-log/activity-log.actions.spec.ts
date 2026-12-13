import {
  ACTION_CATEGORY,
  ACTION_LABEL,
  ACTIVITY_ACTIONS,
} from './activity-log.actions';

describe('activity action catalog', () => {
  it('gives every action its own key, category and human label', () => {
    const categories = [
      'BOOKINGS',
      'PAYMENTS',
      'TEAM',
      'VENUE',
      'OPEN_PLAY',
      'SYSTEM',
    ];
    expect(Object.keys(ACTION_CATEGORY).sort()).toEqual(
      Object.values(ACTIVITY_ACTIONS).sort(),
    );
    expect(Object.keys(ACTION_LABEL).sort()).toEqual(
      Object.values(ACTIVITY_ACTIONS).sort(),
    );
    for (const [key, action] of Object.entries(ACTIVITY_ACTIONS)) {
      expect(action).toBe(key);
      expect(categories).toContain(ACTION_CATEGORY[action]);
      expect(ACTION_LABEL[action].trim().length).toBeGreaterThan(0);
      expect(ACTION_LABEL[action]).not.toContain('_');
    }
  });

  it('includes venue operation actions including staff cancellation', () => {
    expect(ACTIVITY_ACTIONS).toMatchObject({
      TENANT_CREATED: 'TENANT_CREATED',
      OWNER_INVITE_REDEEMED: 'OWNER_INVITE_REDEEMED',
      TEAM_MEMBER_SCOPE_CHANGED: 'TEAM_MEMBER_SCOPE_CHANGED',
      TEAM_MEMBER_REACTIVATED: 'TEAM_MEMBER_REACTIVATED',
      VENUE_ACTIVATED: 'VENUE_ACTIVATED',
      ACTIVITY_LOG_ARCHIVED: 'ACTIVITY_LOG_ARCHIVED',
    });
    expect(ACTIVITY_ACTIONS).toHaveProperty('OPEN_PLAY_CANCELLED');
    expect(ACTION_CATEGORY.OPEN_PLAY_CANCELLED).toBe('OPEN_PLAY');
  });
});
