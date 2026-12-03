import type { SegmentWithIdx } from "./animation";

/* Resolve the winning item for a finished spin by the chosen segment's `uid`.
 *
 * `itemsByUid` must be built from the same list the wheel's segments were built from,
 * so the result cannot drift if the live data is reordered or filtered mid-spin.
 */
export function resolveWinnerByUid<T>(chosen: SegmentWithIdx | null, itemsByUid: ReadonlyMap<string, T>): T | null {
    const uid = chosen?.segment.uid;
    if (uid === undefined) {
        return null;
    }
    return itemsByUid.get(uid) ?? null;
}
