// @ts-nocheck
import { describe } from "vitest";

import { Pins } from "@/components/spinning-wheel/pins";
import type { DrawPinsProps, PinsProps } from "@/components/spinning-wheel/pins";
import { CanvasCtxMock, compareCtxMockMethodCalls } from "test/components/spinning-wheel/canvasCtxMock";
import { Winwheel } from "test/components/spinning-wheel/Winwheel.mjs";

function genPinsAndWinwheelFromProps(
    pinsProps: PinsProps,
    drawPinsProps: Omit<DrawPinsProps, "ctx">
): {
    drawPinsProps: DrawPinsProps;
    pins: Pins;
    pinsCtx: typeof CanvasCtxMock;
    winwheel: Winwheel;
    winwheelCtx: typeof CanvasCtxMock;
} {
    const pins = new Pins(pinsProps);
    const pinsCtx = new CanvasCtxMock();
    const _drawPinsProps = {
        ...drawPinsProps,
        ctx: pinsCtx,
    };

    const winwheel = new Winwheel({
        pins: pinsProps,
        ...drawPinsProps,
    });
    const winwheelCtx = new CanvasCtxMock();
    // This is a hack to avoid mocking document.getElementById in Winwheel.setCanvasId
    winwheel.ctx = winwheelCtx;

    return {
        drawPinsProps: _drawPinsProps,
        pins: pins,
        pinsCtx: pinsCtx,
        winwheel: winwheel,
        winwheelCtx: winwheelCtx,
    };
}

describe("Pins.draw", () => {
    const _drawPinsProps = {
        centerX: 5,
        centerY: 5,
        outerRadius: 50,
        rotationAngle: 25,
        scaleFactor: 1,
    };
    describe.each([
        ["when pins are not visible", { number: 5, visible: false }],
        ["when pins are visible and but no pins", { number: 0, visible: true }],
        ["when pins are visible and at least one pin", { number: 5, visible: true }],
    ])("%s", (_testName, pinsProps) => {
        const { drawPinsProps, pins, pinsCtx, winwheel, winwheelCtx } = genPinsAndWinwheelFromProps(
            pinsProps,
            _drawPinsProps
        );

        pins.draw(drawPinsProps);
        if (pinsProps.visible) {
            winwheel.drawPins();
        }

        compareCtxMockMethodCalls(pinsCtx, winwheelCtx, "matches Winwheel.drawPins() calls to ctx.%s");
    });
});
