//@ts-nocheck
import { describe } from "vitest";

import { PointerGuide } from "@/components/spinning-wheel/pointerGuide";
import type { DrawPointerGuideProps, PointerGuideProps } from "@/components/spinning-wheel/pointerGuide";
import { CanvasCtxMock, compareCtxMockMethodCalls } from "test/components/spinning-wheel/canvasCtxMock";
import { Winwheel } from "test/components/spinning-wheel/Winwheel.mjs";

function genPointerGuideAndWinwheelFromProps(
    pointerGuideProps: PointerGuideProps,
    drawPointerGuideProps: Omit<DrawPointerGuideProps, "ctx">
): {
    drawPointerGuideProps: DrawPointerGuideProps;
    pointerGuide: PointerGuide;
    pointerGuideCtx: typeof CanvasCtxMock;
    winwheel: Winwheel;
    winwheelCtx: typeof CanvasCtxMock;
} {
    const pointerGuide = new PointerGuide(pointerGuideProps);
    const pointerGuideCtx = new CanvasCtxMock();
    const _drawPointerGuideProps = {
        ...drawPointerGuideProps,
        ctx: pointerGuideCtx,
    };

    const { lineWidth, strokeStyle } = pointerGuideProps;
    const winwheel = new Winwheel({
        pointerGuide: {
            lineWidth: lineWidth,
            strokeStyle: strokeStyle,
            display: pointerGuideProps.visible,
        },
        ...drawPointerGuideProps,
    });
    const winwheelCtx = new CanvasCtxMock();
    // This is a hack to avoid mocking document.getElementById in Winwheel.setCanvasId
    winwheel.ctx = winwheelCtx;

    return {
        drawPointerGuideProps: _drawPointerGuideProps,
        pointerGuide: pointerGuide,
        pointerGuideCtx: pointerGuideCtx,
        winwheel: winwheel,
        winwheelCtx: winwheelCtx,
    };
}

describe("PointerGuide.draw", () => {
    const _drawPointerGuideProps = {
        centerX: 5,
        centerY: 5,
        outerRadius: 50,
        pointerAngle: 25,
        scaleFactor: 1,
    };
    describe.each([
        ["when pointerGuide is not visible", { visible: false }],
        ["when pointerGuide is visible", { visible: true }],
    ])("%s", (_testName, pointerGuideProps) => {
        const { drawPointerGuideProps, pointerGuide, pointerGuideCtx, winwheel, winwheelCtx } =
            genPointerGuideAndWinwheelFromProps(pointerGuideProps, _drawPointerGuideProps);

        pointerGuide.draw(drawPointerGuideProps);
        if (pointerGuide.visible) {
            winwheel.drawPointerGuide();
        }

        compareCtxMockMethodCalls(pointerGuideCtx, winwheelCtx, "matches Winwheel.drawPointerGuide() calls to ctx.%s");
    });
});
