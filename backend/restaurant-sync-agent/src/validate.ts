import type { TransformCsvRecordMap } from "./csv";

// These mirror `DollarSigns` and `MealType` in client/src/stores/filterStore.ts, which is the
// source of truth. The client and backend share no code, so the duplication is deliberate:
// update both together.
export const VALID_PRICES: readonly string[] = ["$", "$$", "$$$", "$$$$"];
export const VALID_MEAL_TYPES: readonly string[] = ["breakfast", "lunch", "dinner", "dessert", "drinks"];

const REQUIRED_STRING_COLUMNS = ["name", "cuisine", "city", "state", "country", "neighborhood"];
const NULLABLE_STRING_COLUMNS = ["reservationLink", "websiteLink"];
const MAX_ERRORS_IN_MESSAGE = 10;
const MAX_VALUE_LENGTH = 60;

export interface RecordError {
    /* 1-based position among the parsed records (the header and blank rows are not counted). */
    record: number;
    column: string;
    value: unknown;
    reason: string;
}

function formatValue(value: unknown): string {
    const text = value === undefined ? "undefined" : JSON.stringify(value);
    return text.length > MAX_VALUE_LENGTH ? `${text.slice(0, MAX_VALUE_LENGTH)}...` : text;
}

/* Check every record against the shape the client app assumes, returning all problems found.
 */
export function validateRestaurantRecords(records: TransformCsvRecordMap[]): RecordError[] {
    const errors: RecordError[] = [];

    records.forEach((restaurant, idx) => {
        const record = idx + 1;
        const fail = (column: string, reason: string) =>
            errors.push({ record, column, value: restaurant[column], reason });

        for (const column of REQUIRED_STRING_COLUMNS) {
            const value = restaurant[column];
            if (typeof value !== "string" || value.trim().length === 0) {
                fail(column, "must be a non-empty string");
            }
        }

        const price = restaurant.price;
        if (typeof price !== "string" || !VALID_PRICES.includes(price)) {
            fail("price", `must be one of ${VALID_PRICES.join(", ")}`);
        }

        const mealTypes = restaurant.mealTypes;
        if (!Array.isArray(mealTypes)) {
            fail("mealTypes", "must be an array");
        } else {
            for (const mealType of mealTypes) {
                if (!VALID_MEAL_TYPES.includes(mealType)) {
                    errors.push({
                        record,
                        column: "mealTypes",
                        value: mealType,
                        reason: `must be one of ${VALID_MEAL_TYPES.join(", ")}`,
                    });
                }
            }
        }

        if (!Array.isArray(restaurant.labels)) {
            fail("labels", "must be an array");
        }

        for (const column of NULLABLE_STRING_COLUMNS) {
            const value = restaurant[column];
            if (value !== null && typeof value !== "string") {
                fail(column, "must be a string or null");
            }
        }
    });

    return errors;
}

/* Throw a single error summarizing every invalid record, so a bad spreadsheet row fails the
 * sync run instead of publishing data the client cannot safely consume.
 */
export function assertValidRestaurantRecords(records: TransformCsvRecordMap[]): void {
    const errors = validateRestaurantRecords(records);
    if (errors.length === 0) {
        return;
    }

    const sample = errors
        .slice(0, MAX_ERRORS_IN_MESSAGE)
        .map(
            (error) =>
                `record ${error.record}, column "${error.column}", value ${formatValue(error.value)}: ${error.reason}`
        )
        .join("; ");
    const more = errors.length > MAX_ERRORS_IN_MESSAGE ? `; and ${errors.length - MAX_ERRORS_IN_MESSAGE} more` : "";
    throw new Error(
        `Restaurant data failed validation with ${errors.length} error(s), not uploading (${sample}${more})`
    );
}
