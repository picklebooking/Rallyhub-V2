import type { INestApplication } from '@nestjs/common';
import type { Server } from 'node:http';
import request from 'supertest';
import type {
  EquipmentItem,
  PublicEquipmentResponse,
  RemoveEquipmentResponse,
  ReservationResponse,
  VenueEquipmentResponse,
} from '@workspace/shared';
import { priceBooking } from '../court-book/pricing';
import type { HttpTestSession } from '../test-support/auth-session';
import { localSlot } from '../test-support/booking-times';
import { HttpFixtures, teardownHttpSuite } from '../test-support/fixtures';
import { createHttpTestApp } from '../test-support/http-app';

const describeIfDb = process.env.TEST_DATABASE_URL ? describe : describe.skip;

describeIfDb('Equipment rental HTTP (requires TEST_DATABASE_URL)', () => {
  let app: INestApplication;
  let fixtures: HttpFixtures;
  let staff: HttpTestSession;
  let outsider: HttpTestSession;
  let players: HttpTestSession[];
  const start = localSlot('Asia/Manila', 3, 600).toISOString();

  beforeAll(async () => {
    app = await createHttpTestApp();
    fixtures = new HttpFixtures();
    staff = await fixtures.signUp(app, { name: 'Equipment Staff' });
    outsider = await fixtures.signUp(app, { name: 'Other Tenant Staff' });
    players = await Promise.all(
      [1, 2, 3, 4].map((n) =>
        fixtures.signUp(app, { name: `Equipment Player ${n}` }),
      ),
    );
    const otherTenant = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(outsider.userId, otherTenant.id, 'OWNER');
  });
  afterEach(() => fixtures.expireHolds());
  afterAll(() => teardownHttpSuite(app, fixtures));

  const agent = () => request(app.getHttpServer() as Server);

  async function venue(opts: { enabled?: boolean } = {}) {
    const tenant = await fixtures.createTenant('ACTIVE');
    await fixtures.addMember(staff.userId, tenant.id, 'STAFF');
    const created = await fixtures.createBookingReadyVenue(tenant.id);
    const courts = await Promise.all([
      fixtures.createCourt(created.id),
      fixtures.createCourt(created.id),
    ]);
    const row = await fixtures.db.venue.update({
      where: { id: created.id },
      data: { equipmentRentalEnabled: opts.enabled ?? true },
      select: { slug: true },
    });
    return { venueId: created.id, slug: row.slug, courts };
  }

  const reserve = (
    player: HttpTestSession,
    venueId: string,
    courtId: string,
    equipment: { equipmentId: string; quantity: number }[],
    at = start,
  ) =>
    agent()
      .post('/v1/reservations')
      .set('Cookie', player.cookie)
      .set('X-Venue-Id', venueId)
      .send({ items: [{ courtId, start: at, durationHours: 2 }], equipment });

  const catalog = (slug: string, query = '') =>
    agent().get(`/v1/public/venues/${slug}/equipment${query}`);

  const window = () => {
    const end = new Date(+new Date(start) + 2 * 3_600_000).toISOString();
    return `?start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}`;
  };

  describe('catalog management', () => {
    it('lets venue staff create, edit, toggle and list items; outsiders and players get 403', async () => {
      const { venueId } = await venue({ enabled: false });
      const base = `/v1/venues/${venueId}/equipment`;
      const created = await agent()
        .post(base)
        .set('Cookie', staff.cookie)
        .send({
          name: '  Pro   paddle ',
          price: '150.5',
          quantity: 6,
          isActive: true,
        })
        .expect(201);
      const item = created.body as EquipmentItem;
      expect(item).toMatchObject({
        name: 'Pro paddle',
        price: '150.50',
        quantity: 6,
        isActive: true,
        description: null,
      });

      const edited = await agent()
        .patch(`${base}/${item.id}`)
        .set('Cookie', staff.cookie)
        .send({
          name: 'Pro paddle',
          description: 'Graphite',
          price: '175',
          quantity: 8,
          isActive: true,
        })
        .expect(200);
      expect(edited.body).toMatchObject({ price: '175.00', quantity: 8 });

      await agent()
        .put(`${base}/${item.id}/active`)
        .set('Cookie', staff.cookie)
        .send({ isActive: false })
        .expect(200);

      const list = await agent()
        .get(base)
        .set('Cookie', staff.cookie)
        .expect(200);
      const body = list.body as VenueEquipmentResponse;
      expect(body.enabled).toBe(false);
      expect(body.items).toEqual([
        expect.objectContaining({ id: item.id, isActive: false }),
      ]);
      expect(body.stats).toEqual({
        totalItems: 1,
        unitsOutToday: 0,
        revenueThisMonth: '0.00',
      });

      for (const user of [outsider, players[0]]) {
        await agent().get(base).set('Cookie', user.cookie).expect(403);
        await agent()
          .post(base)
          .set('Cookie', user.cookie)
          .send({ name: 'X', price: '1', quantity: 1, isActive: true })
          .expect(403);
        await agent()
          .delete(`${base}/${item.id}`)
          .set('Cookie', user.cookie)
          .expect(403);
        await agent()
          .put(`/v1/venues/${venueId}/equipment-rental`)
          .set('Cookie', user.cookie)
          .send({ enabled: true })
          .expect(403);
      }
      await agent().get(base).expect(401);

      const audit = await fixtures.db.activityLog.findMany({
        where: { venueId, entityType: 'Equipment' },
        orderBy: { seq: 'asc' },
        select: { action: true },
      });
      expect(audit.map((row) => row.action)).toEqual([
        'EQUIPMENT_CREATED',
        'EQUIPMENT_UPDATED',
        'EQUIPMENT_UPDATED',
      ]);
    });

    it('rejects invalid fields and case-insensitive duplicate names', async () => {
      const { venueId } = await venue();
      const base = `/v1/venues/${venueId}/equipment`;
      const post = (body: Record<string, unknown>) =>
        agent().post(base).set('Cookie', staff.cookie).send(body);
      const valid = {
        name: 'Balls',
        price: '50',
        quantity: 10,
        isActive: true,
      };
      for (const patch of [
        { name: '' },
        { price: '-1' },
        { price: 'free' },
        { quantity: 1.5 },
        { quantity: -2 },
      ])
        await post({ ...valid, ...patch }).expect(400);
      await post(valid).expect(201);
      const duplicate = await post({ ...valid, name: '  BALLS ' }).expect(409);
      expect(duplicate.body).toMatchObject({ code: 'EQUIPMENT_NAME_TAKEN' });
      const other = (await post({ ...valid, name: 'Paddles' }).expect(201))
        .body as EquipmentItem;
      await agent()
        .patch(`${base}/${other.id}`)
        .set('Cookie', staff.cookie)
        .send({ ...valid, name: 'balls' })
        .expect(409);
      await agent()
        .patch(`${base}/00000000-0000-4000-8000-000000000000`)
        .set('Cookie', staff.cookie)
        .send(valid)
        .expect(404);
    });

    it('hard-deletes a never-rented item and archives a rented one, freeing its name', async () => {
      const { venueId, slug, courts } = await venue();
      const base = `/v1/venues/${venueId}/equipment`;
      const unused = await fixtures.createEquipment(venueId, {
        name: 'Unused',
      });
      const rented = await fixtures.createEquipment(venueId, {
        name: 'Rented',
      });
      await reserve(players[0], venueId, courts[0].id, [
        { equipmentId: rented.id, quantity: 1 },
      ]).expect(201);

      const removed = await agent()
        .delete(`${base}/${unused.id}`)
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(removed.body as RemoveEquipmentResponse).toEqual({
        outcome: 'removed',
      });
      const archived = await agent()
        .delete(`${base}/${rented.id}`)
        .set('Cookie', staff.cookie)
        .expect(200);
      expect(archived.body as RemoveEquipmentResponse).toEqual({
        outcome: 'archived',
      });
      expect(
        await fixtures.db.equipment.findUnique({ where: { id: unused.id } }),
      ).toBeNull();
      const archivedRow = await fixtures.db.equipment.findUniqueOrThrow({
        where: { id: rented.id },
      });
      expect(archivedRow.isActive).toBe(false);
      expect(archivedRow.archivedAt).toBeInstanceOf(Date);

      const list = (
        await agent().get(base).set('Cookie', staff.cookie).expect(200)
      ).body as VenueEquipmentResponse;
      expect(list.items).toEqual([]);
      expect(
        ((await catalog(slug).expect(200)).body as PublicEquipmentResponse)
          .items,
      ).toEqual([]);
      await agent()
        .delete(`${base}/${rented.id}`)
        .set('Cookie', staff.cookie)
        .expect(404);
      await agent()
        .post(base)
        .set('Cookie', staff.cookie)
        .send({ name: 'rented', price: '1', quantity: 1, isActive: true })
        .expect(201);
    });

    it('switches the feature per venue and records the change once', async () => {
      const { venueId, slug } = await venue({ enabled: false });
      await fixtures.createEquipment(venueId);
      expect((await catalog(slug).expect(200)).body).toEqual({
        enabled: false,
        items: [],
      });
      for (const enabled of [true, true])
        await agent()
          .put(`/v1/venues/${venueId}/equipment-rental`)
          .set('Cookie', staff.cookie)
          .send({ enabled })
          .expect(200, { enabled: true });
      expect(
        ((await catalog(slug).expect(200)).body as PublicEquipmentResponse)
          .enabled,
      ).toBe(true);
      expect(
        await fixtures.db.activityLog.count({
          where: { venueId, action: 'EQUIPMENT_RENTAL_TOGGLED' },
        }),
      ).toBe(1);
    });
  });

  describe('public catalog', () => {
    it('exposes only rentable items with name, price and free units for the window', async () => {
      const { venueId, slug, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, {
        name: 'Paddle',
        price: '120.00',
        quantity: 3,
      });
      await fixtures.createEquipment(venueId, {
        name: 'Hidden',
        isActive: false,
      });
      await reserve(players[0], venueId, courts[0].id, [
        { equipmentId: paddle.id, quantity: 2 },
      ]).expect(201);

      const overlapping = (await catalog(slug, window()).expect(200))
        .body as PublicEquipmentResponse;
      expect(overlapping).toEqual({
        enabled: true,
        items: [
          {
            id: paddle.id,
            name: 'Paddle',
            description: null,
            price: '120.00',
            available: 1,
          },
        ],
      });
      expect(
        ((await catalog(slug).expect(200)).body as PublicEquipmentResponse)
          .items[0].available,
      ).toBe(3);

      await catalog(slug, `?start=${encodeURIComponent(start)}`).expect(400);
      await catalog(
        slug,
        `?start=${encodeURIComponent(start)}&end=${encodeURIComponent(start)}`,
      ).expect(400);
      await catalog('no-such-venue').expect(404);
    });
  });

  describe('checkout', () => {
    it('prices equipment on the server, snapshots name and price, and adds it to the total', async () => {
      const { venueId, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, {
        name: 'Paddle',
        price: '75.25',
        quantity: 4,
      });
      const balls = await fixtures.createEquipment(venueId, {
        name: 'Balls',
        price: '40.00',
      });
      const response = await reserve(players[0], venueId, courts[0].id, [
        { equipmentId: paddle.id, quantity: 2 },
        { equipmentId: balls.id, quantity: 1 },
      ]).expect(201);
      const body = response.body as ReservationResponse;
      const court = priceBooking({
        startMinuteOfDay: 600,
        durationHours: 2,
        hourlyRate: '800.00',
        eveningRate: null,
        eveningStartsAtMinute: 1020,
      });
      expect(body.equipment).toEqual([
        {
          equipmentId: balls.id,
          name: 'Balls',
          unitPrice: '40.00',
          quantity: 1,
          subtotal: '40.00',
        },
        {
          equipmentId: paddle.id,
          name: 'Paddle',
          unitPrice: '75.25',
          quantity: 2,
          subtotal: '150.50',
        },
      ]);
      expect(body.total).toBe((Number(court) + 190.5).toFixed(2));

      await fixtures.db.equipment.update({
        where: { id: paddle.id },
        data: { name: 'Renamed', price: '999.00' },
      });
      const reread = (
        await agent()
          .get(`/v1/reservations/${body.reference}`)
          .set('Cookie', players[0].cookie)
          .expect(200)
      ).body as ReservationResponse;
      expect(reread.equipment).toEqual(body.equipment);
      expect(reread.total).toBe(body.total);

      const mine = await agent()
        .get('/v1/me/reservations')
        .set('Cookie', players[0].cookie)
        .expect(200);
      expect(
        (
          mine.body as {
            reservations: { reference: string; equipment: unknown }[];
          }
        ).reservations.find((r) => r.reference === body.reference)?.equipment,
      ).toEqual(body.equipment);
    });

    it('leaves a booking without equipment unchanged', async () => {
      const { venueId, courts } = await venue({ enabled: false });
      const body = (
        await reserve(players[1], venueId, courts[0].id, []).expect(201)
      ).body as ReservationResponse;
      expect(body.equipment).toEqual([]);
    });

    it('rejects rentals while the feature is off, and unknown, inactive or foreign items', async () => {
      const off = await venue({ enabled: false });
      const offItem = await fixtures.createEquipment(off.venueId);
      const disabled = await reserve(
        players[0],
        off.venueId,
        off.courts[0].id,
        [{ equipmentId: offItem.id, quantity: 1 }],
      ).expect(409);
      expect(disabled.body).toMatchObject({ code: 'EQUIPMENT_DISABLED' });

      const on = await venue();
      const inactive = await fixtures.createEquipment(on.venueId, {
        isActive: false,
      });
      for (const equipmentId of [
        inactive.id,
        offItem.id,
        '00000000-0000-4000-8000-000000000000',
      ]) {
        const rejected = await reserve(
          players[0],
          on.venueId,
          on.courts[0].id,
          [{ equipmentId, quantity: 1 }],
        ).expect(409);
        expect(rejected.body).toMatchObject({
          code: 'EQUIPMENT_UNAVAILABLE',
          equipmentId,
        });
      }
      const duplicate = await reserve(players[0], on.venueId, on.courts[0].id, [
        { equipmentId: inactive.id, quantity: 1 },
        { equipmentId: inactive.id, quantity: 1 },
      ]).expect(400);
      expect(duplicate.status).toBe(400);
      expect(
        await fixtures.db.reservation.count({
          where: { venueId: { in: [off.venueId, on.venueId] } },
        }),
      ).toBe(0);
    });

    it('rejects more units than are free in overlapping windows only', async () => {
      const { venueId, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, { quantity: 2 });
      await reserve(players[0], venueId, courts[0].id, [
        { equipmentId: paddle.id, quantity: 2 },
      ]).expect(201);
      const taken = await reserve(players[1], venueId, courts[1].id, [
        { equipmentId: paddle.id, quantity: 1 },
      ]).expect(409);
      expect(taken.body).toMatchObject({
        code: 'EQUIPMENT_UNAVAILABLE',
        equipmentId: paddle.id,
      });
      // The court slot is free; only the rental failed, so nothing was written.
      expect(
        await fixtures.db.reservation.count({
          where: { venueId, userId: players[1].userId },
        }),
      ).toBe(0);
      const later = localSlot('Asia/Manila', 3, 720).toISOString();
      await reserve(
        players[1],
        venueId,
        courts[1].id,
        [{ equipmentId: paddle.id, quantity: 2 }],
        later,
      ).expect(201);
    });

    it('counts peak concurrent use, so back-to-back rentals do not block an overlapping one', async () => {
      const { venueId, slug, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, { quantity: 2 });
      // 10:00-12:00 and 12:00-14:00 never overlap each other.
      await reserve(players[0], venueId, courts[0].id, [
        { equipmentId: paddle.id, quantity: 1 },
      ]).expect(201);
      await reserve(
        players[1],
        venueId,
        courts[0].id,
        [{ equipmentId: paddle.id, quantity: 1 }],
        localSlot('Asia/Manila', 3, 720).toISOString(),
      ).expect(201);
      const middle = localSlot('Asia/Manila', 3, 660).toISOString();
      const middleEnd = localSlot('Asia/Manila', 3, 780).toISOString();
      const free = (
        await catalog(
          slug,
          `?start=${encodeURIComponent(middle)}&end=${encodeURIComponent(middleEnd)}`,
        ).expect(200)
      ).body as PublicEquipmentResponse;
      expect(free.items[0].available).toBe(1);
      // 11:00-13:00 overlaps both, but only one unit is in use at any instant.
      await reserve(
        players[2],
        venueId,
        courts[1].id,
        [{ equipmentId: paddle.id, quantity: 1 }],
        middle,
      ).expect(201);
      const after = (
        await catalog(
          slug,
          `?start=${encodeURIComponent(middle)}&end=${encodeURIComponent(middleEnd)}`,
        ).expect(200)
      ).body as PublicEquipmentResponse;
      expect(after.items[0].available).toBe(0);
    });

    it('lets only one of two concurrent checkouts take the last unit', async () => {
      const { venueId, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, { quantity: 1 });
      const results = await Promise.all([
        reserve(players[2], venueId, courts[0].id, [
          { equipmentId: paddle.id, quantity: 1 },
        ]),
        reserve(players[3], venueId, courts[1].id, [
          { equipmentId: paddle.id, quantity: 1 },
        ]),
      ]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses[0]).toBe(201);
      expect(statuses[1]).toBe(409);
      const loser = results.find((r) => r.status === 409)!;
      expect(['EQUIPMENT_UNAVAILABLE', 'BUSY']).toContain(
        (loser.body as { code: string }).code,
      );
      const held = await fixtures.db.reservationEquipment.aggregate({
        _sum: { quantity: true },
        where: { equipmentId: paddle.id },
      });
      expect(held._sum.quantity).toBe(1);
    });

    it('releases units on expiry and rejection, and refuses to revive an expired hold whose units were taken', async () => {
      const { venueId, slug, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, { quantity: 1 });
      const free = async () =>
        (
          (await catalog(slug, window()).expect(200))
            .body as PublicEquipmentResponse
        ).items[0].available;

      const first = (
        await reserve(players[0], venueId, courts[0].id, [
          { equipmentId: paddle.id, quantity: 1 },
        ]).expect(201)
      ).body as ReservationResponse;
      expect(await free()).toBe(0);

      await fixtures.expireHolds();
      expect(await free()).toBe(1);

      const second = (
        await reserve(players[1], venueId, courts[1].id, [
          { equipmentId: paddle.id, quantity: 1 },
        ]).expect(201)
      ).body as ReservationResponse;
      const revived = await agent()
        .post(`/v1/reservations/${first.reference}/mark-paid`)
        .set('Cookie', players[0].cookie)
        .expect(409);
      expect(revived.body).toMatchObject({ code: 'EQUIPMENT_UNAVAILABLE' });

      await agent()
        .post(`/v1/reservations/${second.reference}/reject`)
        .set('Cookie', staff.cookie)
        .send({ reason: 'No transfer' })
        .expect(201);
      expect(await free()).toBe(1);
      await agent()
        .post(`/v1/reservations/${first.reference}/mark-paid`)
        .set('Cookie', players[0].cookie)
        .expect(201);
      expect(await free()).toBe(0);
    });

    it('counts confirmed rentals in the admin stats', async () => {
      const { venueId, courts } = await venue();
      const paddle = await fixtures.createEquipment(venueId, {
        price: '100.00',
      });
      const today = localSlot('Asia/Manila', 0, 23 * 60);
      const reservation = (
        await reserve(
          players[3],
          venueId,
          courts[0].id,
          [{ equipmentId: paddle.id, quantity: 3 }],
          start,
        ).expect(201)
      ).body as ReservationResponse;
      // Move the rental window into today so it shows as units out today.
      await fixtures.db.reservationEquipment.updateMany({
        where: { reservationId: reservation.id },
        data: {
          startsAt: today,
          endsAt: new Date(+today + 3_600_000),
        },
      });
      await agent()
        .post(`/v1/reservations/${reservation.reference}/confirm`)
        .set('Cookie', staff.cookie)
        .expect(201);
      const stats = (
        (
          await agent()
            .get(`/v1/venues/${venueId}/equipment`)
            .set('Cookie', staff.cookie)
            .expect(200)
        ).body as VenueEquipmentResponse
      ).stats;
      expect(stats.totalItems).toBe(1);
      expect(stats.unitsOutToday).toBe(3);
      expect(stats.revenueThisMonth).toBe('300.00');
    });
  });
});
