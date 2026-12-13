import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { CreateOwnerInviteDto } from './create-owner-invite.dto';

describe('CreateOwnerInviteDto note limit', () => {
  it('accepts a 500 character note', async () => {
    const errors = await validate(
      plainToInstance(CreateOwnerInviteDto, { note: 'x'.repeat(500) }),
    );
    expect(errors).toEqual([]);
  });
  it('rejects a 501 character note', async () => {
    const errors = await validate(
      plainToInstance(CreateOwnerInviteDto, { note: 'x'.repeat(501) }),
    );
    expect(errors).toHaveLength(1);
    expect(errors[0].property).toBe('note');
    expect(errors[0].constraints).toHaveProperty('maxLength');
  });
});
