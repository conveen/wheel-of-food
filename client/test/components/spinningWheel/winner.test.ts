import { describe, expect, it } from "vitest";

import { Segment } from "@/components/spinningWheel/segment";
import { resolveWinnerByUid } from "@/components/spinningWheel/winner";

interface Item {
    uid: string;
    name: string;
}

function buildWheel(items: Item[]): { segments: Segment[]; itemsByUid: Map<string, Item> } {
    return {
        segments: items.map((item) => new Segment({ text: item.name, uid: item.uid })),
        itemsByUid: new Map(items.map((item) => [item.uid, item])),
    };
}

describe("Segment uid", () => {
    it("carries the uid from props and defaults to undefined", () => {
        expect(new Segment({ uid: "a" }).uid).toBe("a");
        expect(new Segment({}).uid).toBeUndefined();
    });
});

describe("resolveWinnerByUid", () => {
    const items: Item[] = [
        { uid: "a", name: "A" },
        { uid: "b", name: "B" },
        { uid: "c", name: "C" },
    ];

    it("returns null when no segment was chosen", () => {
        expect(resolveWinnerByUid(null, buildWheel(items).itemsByUid)).toBeNull();
    });

    it("returns null when the segment has no uid", () => {
        const chosen = { idx: 0, segment: new Segment({ text: "A" }) };
        expect(resolveWinnerByUid(chosen, buildWheel(items).itemsByUid)).toBeNull();
    });

    it("returns null when the uid is unknown", () => {
        const chosen = { idx: 0, segment: new Segment({ uid: "zzz" }) };
        expect(resolveWinnerByUid(chosen, buildWheel(items).itemsByUid)).toBeNull();
    });

    it("resolves the item that matches the chosen segment", () => {
        const { segments, itemsByUid } = buildWheel(items);
        expect(resolveWinnerByUid({ idx: 1, segment: segments[1] }, itemsByUid)).toBe(items[1]);
    });

    it("is unaffected when the live list is reordered or filtered after the wheel was built", () => {
        const { segments, itemsByUid } = buildWheel(items);
        // Live list changes after the wheel was drawn; the wheel's own map is untouched.
        const liveList = [items[2], items[0]];
        const chosen = { idx: 1, segment: segments[1] };

        // Old behavior: positional lookup against the live list picks the wrong item.
        expect(liveList.at(chosen.idx)).toBe(items[0]);
        expect(resolveWinnerByUid(chosen, itemsByUid)).toBe(items[1]);
    });
});
