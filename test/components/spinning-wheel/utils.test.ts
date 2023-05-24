import { describe, expect, it } from "vitest";

import * as utils from "@/components/spinning-wheel/utils";

describe("degreesToRadians", () => {
    it.each([
        [25, 0.4363],
        [50, 0.8727],
        [75, 1.309],
        [100, 1.7453],
        [150, 2.618],
        [200, 3.4907],
        [300, 5.236],
        [360, 6.2832],
    ])("calculates radians of %i to four sig figs", (degrees, expected) => {
        expect(utils.degreesToRadians(degrees)).toBeCloseTo(expected, 4);
    });
});

const falseyValues = [false, 0, -0, 0.0, 0x0, "", ``, null, NaN];

describe("isUndefined", () => {
    it("returns true for undefined", () => {
        expect(utils.isUndefined(undefined)).toBe(true);
    });

    it("returns false for other falsey values", () => {
        falseyValues.forEach((value) => {
            expect(utils.isUndefined(value)).toBe(false);
        });
    });
});

describe("propertyIsUndefined", () => {
    it("returns true for undefined property", () => {
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        expect(utils.isUndefined(({} as any).nonExistentProperty)).toBe(true);
    });

    it("returns false for other falsey property", () => {
        falseyValues.forEach((value) => {
            const obj = { falseyProperty: value };
            expect(utils.isUndefined(obj.falseyProperty)).toBe(false);
        });
    });
});

describe("setPropertyIfUndefined", () => {
    it("sets value for undefined property", () => {
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
        const obj: any = {};
        expect(obj.nonExistentProperty).toBeUndefined();
        utils.setPropertyIfUndefined(obj, "nonExistentProperty", 5);
        expect(obj.nonExistentProperty).toBe(5);
    });

    it("does not set value for property with falsey value", () => {
        falseyValues.forEach((value) => {
            const obj = { falseyProperty: value };
            expect(obj.falseyProperty).toBe(value);
            utils.setPropertyIfUndefined(obj, "falseyProperty", 25);
            expect(obj.falseyProperty).toBe(value);
        });
    });
});
