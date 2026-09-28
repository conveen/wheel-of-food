import { createPinia, setActivePinia } from "pinia";
import { beforeEach, describe, expect, it } from "vitest";

import { DollarSigns, MealType, useFilterStore } from "@/stores/filterStore";
import type { Restaurant } from "@/stores/filterStore";

function makeRestaurant(overrides: Partial<Restaurant>): Restaurant {
    return {
        city: "Springfield",
        country: "US",
        cuisine: "American",
        labels: [],
        mealTypes: [MealType.Dinner],
        name: "Restaurant",
        neighborhood: "Downtown",
        price: DollarSigns.Two,
        reservationLink: null,
        state: "IL",
        websiteLink: null,
        ...overrides,
    };
}

describe("useFilterStore", () => {
    beforeEach(() => {
        setActivePinia(createPinia());
    });

    it("keeps every cuisine in the dropdown options after selecting one", () => {
        const store = useFilterStore();
        store.initializeRestaurants([
            makeRestaurant({ name: "Pasta Place", cuisine: "Italian" }),
            makeRestaurant({ name: "Sushi Spot", cuisine: "Japanese" }),
            makeRestaurant({ name: "Taco Truck", cuisine: "Mexican" }),
        ]);

        expect(Object.keys(store.cuisineFilterOptions).sort()).toEqual(["Italian", "Japanese", "Mexican"]);

        store.setCuisine("Italian");

        // Selecting a cuisine must not collapse the dropdown's own option list down to just the
        // selected cuisine - the user needs to be able to switch directly to another one.
        expect(Object.keys(store.cuisineFilterOptions).sort()).toEqual(["Italian", "Japanese", "Mexican"]);
        // But the actual filtered results should still be narrowed to the selected cuisine.
        expect(store.filteredRestaurantGroups?.map((g) => g.name)).toEqual(["Pasta Place"]);
    });

    it("clearPrice() clears a non-empty price filter", () => {
        const store = useFilterStore();
        store.initializeRestaurants([makeRestaurant({ name: "Pasta Place" })]);

        store.addPrice(DollarSigns.Two);
        expect(store.prices.size).toBe(1);

        store.clearPrice();
        expect(store.prices.size).toBe(0);
    });
});
