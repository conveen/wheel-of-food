import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { DollarSigns, MealType, RestaurantGroup } from "@/stores/filterStore";
import type { Restaurant } from "@/stores/filterStore";
import { useRestaurantGroupQueueStore } from "@/stores/restaurantGroupQueueStore";

function makeRestaurantGroup(name: string): RestaurantGroup {
    const restaurant: Restaurant = {
        city: "Springfield",
        country: "US",
        cuisine: "American",
        labels: [],
        mealTypes: [MealType.Dinner],
        name: name,
        neighborhood: "Downtown",
        price: DollarSigns.Two,
        reservationLink: null,
        state: "IL",
        websiteLink: null,
    };
    return new RestaurantGroup(restaurant);
}

describe("useRestaurantGroupQueueStore", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it("evicts the oldest entry and keeps trackingSet in sync with the queue", () => {
        const store = useRestaurantGroupQueueStore();
        const groups = ["A", "B", "C", "D", "E"].map(makeRestaurantGroup);
        groups.forEach((group) => store.insert(group));

        expect(store.size).toBe(5);

        // Inserting a 6th distinct group evicts the oldest ("A").
        const groupF = makeRestaurantGroup("F");
        store.insert(groupF);

        expect(store.size).toBe(5);
        expect(store.getQueue.map((g) => g.name)).toEqual(["F", "E", "D", "C", "B"]);

        // Re-inserting the evicted group ("A") must not corrupt the queue by deleting the most
        // recently inserted entry ("F") instead of the actual oldest one ("B").
        const groupA = makeRestaurantGroup("A");
        store.insert(groupA);

        expect(store.size).toBe(5);
        expect(store.getQueue.map((g) => g.name)).toEqual(["A", "F", "E", "D", "C"]);
        expect(store.getQueue.some((g) => g.name === "F")).toBe(true);
    });

    it("moves an already-queued entry to the front instead of duplicating it", () => {
        const store = useRestaurantGroupQueueStore();
        ["A", "B", "C"].map(makeRestaurantGroup).forEach((group) => store.insert(group));

        store.insert(makeRestaurantGroup("B"));

        expect(store.size).toBe(3);
        expect(store.getQueue.map((g) => g.name)).toEqual(["B", "C", "A"]);
    });
});
