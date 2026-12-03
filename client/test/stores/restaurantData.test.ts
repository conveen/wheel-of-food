import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { parseRestaurantData } from "@/stores/restaurantData";

function makeRow(overrides: Record<string, unknown> = {}): Record<string, unknown> {
    return {
        city: "Springfield",
        country: "US",
        cuisine: "American",
        labels: ["cozy"],
        mealTypes: ["dinner"],
        name: "Restaurant",
        neighborhood: "Downtown",
        price: "$$",
        reservationLink: null,
        state: "IL",
        websiteLink: "https://example.com",
        ...overrides,
    };
}

describe("parseRestaurantData", () => {
    beforeEach(() => {
        vi.spyOn(console, "warn").mockImplementation(() => undefined);
        vi.spyOn(console, "error").mockImplementation(() => undefined);
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("accepts a valid row unchanged", () => {
        const { restaurants, skipped } = parseRestaurantData([makeRow()]);

        expect(skipped).toBe(0);
        expect(restaurants).toEqual([makeRow()]);
    });

    it("defaults null or missing mealTypes and labels to empty arrays", () => {
        const { restaurants, skipped } = parseRestaurantData([
            makeRow({ mealTypes: null, labels: null }),
            makeRow({ mealTypes: undefined, labels: undefined, name: "Other" }),
        ]);

        expect(skipped).toBe(0);
        expect(restaurants.map((r) => [r.mealTypes, r.labels])).toEqual([
            [[], []],
            [[], []],
        ]);
    });

    it("skips rows with an invalid price and keeps the rest", () => {
        const { restaurants, skipped } = parseRestaurantData([makeRow({ price: "$$?" }), makeRow({ name: "Good" })]);

        expect(skipped).toBe(1);
        expect(restaurants.map((r) => r.name)).toEqual(["Good"]);
        expect(console.warn).toHaveBeenCalledWith(expect.stringContaining("index 0"));
    });

    it("skips rows with a missing name or an invalid meal type", () => {
        const { restaurants, skipped } = parseRestaurantData([
            makeRow({ name: "" }),
            makeRow({ mealTypes: ["brunch"] }),
            makeRow({ name: "Good" }),
        ]);

        expect(skipped).toBe(2);
        expect(restaurants).toHaveLength(1);
    });

    it("skips rows that are not objects", () => {
        const { restaurants, skipped } = parseRestaurantData([null, "x", makeRow()]);

        expect(skipped).toBe(2);
        expect(restaurants).toHaveLength(1);
    });

    it("treats a non-array payload as no restaurants", () => {
        expect(parseRestaurantData({ not: "an array" })).toEqual({ restaurants: [], skipped: 0 });
        expect(parseRestaurantData(undefined)).toEqual({ restaurants: [], skipped: 0 });
        expect(console.error).toHaveBeenCalledTimes(2);
    });

    it("ignores unknown extra fields", () => {
        const { restaurants } = parseRestaurantData([makeRow({ extra: "ignored" })]);

        expect(restaurants[0]).not.toHaveProperty("extra");
    });
});
