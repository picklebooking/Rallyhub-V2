import {
  ACTION_LABEL,
  type ActivityAction,
} from '../activity-log/activity-log.actions';
import type { ActivityEntryInput } from '../activity-log/activity-log.types';
import {
  changedFields,
  truncateText,
} from '../activity-log/activity-log.redact';
import type { Equipment } from '../generated/prisma/client';
import type { EquipmentVenue } from './equipment.repository';

function snapshot(row: Equipment | null) {
  if (!row) return null;
  return {
    name: row.name,
    description: truncateText(row.description),
    price: row.price.toFixed(2),
    quantity: row.quantity,
    isActive: row.isActive,
  };
}

const FIELDS = [
  'name',
  'description',
  'price',
  'quantity',
  'isActive',
] as const;

export function equipmentActivity(
  action: Extract<
    ActivityAction,
    'EQUIPMENT_CREATED' | 'EQUIPMENT_UPDATED' | 'EQUIPMENT_REMOVED'
  >,
  venue: EquipmentVenue,
  before: Equipment | null,
  after: Equipment | null,
  metadata: Record<string, unknown> = {},
): ActivityEntryInput {
  const row = (after ?? before) as Equipment;
  return {
    tenantId: venue.tenantId,
    venueId: venue.id,
    action,
    entityType: 'Equipment',
    entityId: row.id,
    entityLabel: row.name,
    summary: ACTION_LABEL[action],
    metadata: {
      venueName: venue.name,
      venueTimezone: venue.timezone,
      ...metadata,
    },
    ...changedFields(snapshot(before), snapshot(after), FIELDS),
  };
}

export function rentalToggleActivity(
  before: EquipmentVenue,
  after: EquipmentVenue,
): ActivityEntryInput {
  return {
    tenantId: after.tenantId,
    venueId: after.id,
    action: 'EQUIPMENT_RENTAL_TOGGLED',
    entityType: 'Venue',
    entityId: after.id,
    entityLabel: after.name,
    summary: ACTION_LABEL.EQUIPMENT_RENTAL_TOGGLED,
    before: { equipmentRentalEnabled: before.equipmentRentalEnabled },
    after: { equipmentRentalEnabled: after.equipmentRentalEnabled },
    metadata: { venueName: after.name, venueTimezone: after.timezone },
  };
}
