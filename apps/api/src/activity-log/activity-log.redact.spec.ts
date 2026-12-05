import { changedFields, maskPhone, truncateText } from './activity-log.redact';

describe('activity log redaction', () => {
  describe('maskPhone', () => {
    it('keeps only the final four digits of a phone number', () => {
      expect(maskPhone('+639171234567')).toBe('••••4567');
      expect(maskPhone('+63 (917) 123-4567')).toBe('••••4567');
    });

    it.each(['12', '1234', 'not a phone'])(
      'does not reveal a short or nonnumeric phone: %s',
      (phone) => expect(maskPhone(phone)).toBe('••••'),
    );

    it.each(['', '   ', null, undefined])('handles empty input %j', (phone) => {
      expect(maskPhone(phone)).toBeNull();
    });
  });

  describe('truncateText', () => {
    it('limits free text to 200 characters including the ellipsis', () => {
      const result = truncateText('a'.repeat(300));
      expect(result).toHaveLength(200);
      expect(result).toBe('a'.repeat(199) + '…');
    });

    it('preserves text at the limit and supports a custom limit', () => {
      expect(truncateText('a'.repeat(200))).toBe('a'.repeat(200));
      expect(truncateText('abcdef', 4)).toBe('abc…');
      expect(truncateText('abcdef', 1)).toBe('…');
      expect(truncateText('abcdef', 0)).toBe('');
    });

    it('handles absent and empty text', () => {
      expect(truncateText(null)).toBeNull();
      expect(truncateText(undefined)).toBeNull();
      expect(truncateText('')).toBe('');
    });
  });

  describe('changedFields', () => {
    it('includes only changed allowlisted fields', () => {
      expect(
        changedFields(
          { a: 1, b: 2, secret: 'x' },
          { a: 1, b: 3, secret: 'y' },
          ['a', 'b'],
        ),
      ).toEqual({ before: { b: 2 }, after: { b: 3 } });
    });

    it('returns null diffs when allowed values are deeply equal', () => {
      expect(
        changedFields(
          { nested: { hours: [1, 2] }, date: new Date('2030-01-01Z') },
          { nested: { hours: [1, 2] }, date: '2030-01-01T00:00:00.000Z' },
          ['nested', 'date'],
        ),
      ).toEqual({ before: null, after: null });
    });

    it('normalizes dates, including nested dates, without mutating inputs', () => {
      const before = { nested: { at: new Date('2030-01-01Z') } };
      const after = { nested: { at: new Date('2030-01-02Z') } };
      expect(changedFields(before, after, ['nested'])).toEqual({
        before: { nested: { at: '2030-01-01T00:00:00.000Z' } },
        after: { nested: { at: '2030-01-02T00:00:00.000Z' } },
      });
      expect(before.nested.at).toBeInstanceOf(Date);
      expect(after.nested.at).toBeInstanceOf(Date);
    });

    it('handles creation, deletion and two absent snapshots', () => {
      expect(changedFields(null, { name: 'Court A' }, ['name'])).toEqual({
        before: null,
        after: { name: 'Court A' },
      });
      expect(changedFields({ name: 'Court A' }, null, ['name'])).toEqual({
        before: { name: 'Court A' },
        after: null,
      });
      expect(changedFields(null, null, [])).toEqual({
        before: null,
        after: null,
      });
    });

    it('ignores disallowed changes and handles null-valued fields', () => {
      expect(changedFields({ secret: 'x' }, { secret: 'y' }, [])).toEqual({
        before: null,
        after: null,
      });
      expect(changedFields({ note: 'old' }, { note: null }, ['note'])).toEqual({
        before: { note: 'old' },
        after: { note: null },
      });
    });
  });
});
