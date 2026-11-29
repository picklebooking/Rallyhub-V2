export function hasManagedVenues(
  venues: ReadonlyArray<unknown> | null | undefined,
): boolean {
  return Boolean(venues?.length)
}
