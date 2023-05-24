import { describe, expect, it } from "vitest";

import { Segment } from "@/components/spinning-wheel/segment";
import { Segment as WinwheelSegment } from "test/components/spinning-wheel/Winwheel.mjs";

describe("Segment.changeImage", () => {
    it("matches Winwheel's Segment.changeImage()", () => {
        const segment = new Segment({});
        const winwheelSegment = new WinwheelSegment();
        const image = "assets/image.png";
        const imageDirection = "N";

        segment.changeImage(image, imageDirection, () => {
            return false;
        });
        winwheelSegment.changeImage(image, imageDirection);

        expect(segment.image).toBe(winwheelSegment.image);
        expect(segment.imageDirection).toBe(winwheelSegment.imageDirection);
        expect(segment.imgData).not.toBeUndefined();
        expect(winwheelSegment.imgData).not.toBeNull();
        expect(segment.imgData?.src).toBe(winwheelSegment.imgData?.src);
    });
});
