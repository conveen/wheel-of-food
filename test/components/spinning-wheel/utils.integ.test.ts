import { describe, expect, it } from "vitest";

import * as utils from "@/components/spinning-wheel/utils";
import { Winwheel } from "test/components/spinning-wheel/Winwheel.mjs";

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
    ])("matches Winwheel.degToRad() with %i degress to four sig figs", (degrees, expected) => {
        const utilsValue = utils.degreesToRadians(degrees);
        const winwheelValue = Winwheel.prototype.degToRad(degrees);
        expect(utilsValue).toBeCloseTo(expected, 4);
        expect(winwheelValue).toBeCloseTo(expected, 4);
        expect(utilsValue).toBeCloseTo(winwheelValue, 4);
    });
});
