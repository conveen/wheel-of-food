import { DollarSigns, MealType } from "./filterStore";
import type { Restaurant } from "./filterStore";

export interface ParsedRestaurantData {
    restaurants: Restaurant[];
    skipped: number;
}

const REQUIRED_STRING_FIELDS = ["name", "country", "state", "city", "neighborhood", "cuisine"] as const;
const PRICES: readonly string[] = Object.values(DollarSigns);
const MEAL_TYPES: readonly string[] = Object.values(MealType);

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseStringArray(value: unknown, field: string): string[] {
    if (value === null || value === undefined) {
        return [];
    }
    if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
        throw new Error(`${field} must be an array of strings`);
    }
    return [...value];
}

function parseNullableString(value: unknown, field: string): string | null {
    if (value === null || value === undefined) {
        return null;
    }
    if (typeof value !== "string") {
        throw new Error(`${field} must be a string or null`);
    }
    return value;
}

function parseRestaurant(raw: unknown): Restaurant {
    if (!isRecord(raw)) {
        throw new Error("row is not an object");
    }

    for (const field of REQUIRED_STRING_FIELDS) {
        const value = raw[field];
        if (typeof value !== "string" || value.trim() === "") {
            throw new Error(`${field} must be a non-empty string`);
        }
    }

    if (typeof raw.price !== "string" || !PRICES.includes(raw.price)) {
        throw new Error(`invalid price ${JSON.stringify(raw.price)}`);
    }

    const mealTypes = parseStringArray(raw.mealTypes, "mealTypes");
    const invalidMealType = mealTypes.find((mealType) => !MEAL_TYPES.includes(mealType));
    if (invalidMealType !== undefined) {
        throw new Error(`invalid meal type ${JSON.stringify(invalidMealType)}`);
    }

    return {
        city: raw.city as string,
        country: raw.country as string,
        cuisine: raw.cuisine as string,
        labels: parseStringArray(raw.labels, "labels"),
        mealTypes: mealTypes as MealType[],
        name: raw.name as string,
        neighborhood: raw.neighborhood as string,
        price: raw.price as DollarSigns,
        reservationLink: parseNullableString(raw.reservationLink, "reservationLink"),
        state: raw.state as string,
        websiteLink: parseNullableString(raw.websiteLink, "websiteLink"),
    };
}

/* Narrow untyped restaurant JSON into `Restaurant[]`.
 *
 * Rows that cannot be repaired with a safe default (e.g. an invalid price or a missing name) are skipped
 * with a warning so one bad row does not break filtering for the whole app.
 */
export function parseRestaurantData(data: unknown): ParsedRestaurantData {
    if (!Array.isArray(data)) {
        console.error("Restaurant data is not an array, treating it as empty");
        return { restaurants: [], skipped: 0 };
    }

    const restaurants: Restaurant[] = [];
    let skipped = 0;
    data.forEach((raw, idx) => {
        try {
            restaurants.push(parseRestaurant(raw));
        } catch (err) {
            skipped += 1;
            console.warn(`Skipping restaurant at index ${idx}: ${(err as Error).message}`);
        }
    });

    return { restaurants, skipped };
}
