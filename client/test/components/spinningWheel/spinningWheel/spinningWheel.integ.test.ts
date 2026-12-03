// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Segment } from "@/components/spinningWheel/segment";
import { SpinningWheel } from "@/components/spinningWheel/spinningWheel";
import type { SpinningWheelProps } from "@/components/spinningWheel/spinningWheel";
import { CanvasCtxMock, compareCtxMockMethodCalls } from "test/components/spinningWheel/canvasCtxMock";
import { Winwheel } from "test/components/spinningWheel/Winwheel";

const WHEEL_PRIMITIVE_PROPERTIES = [
    "clearTheCanvas",
    "centerX",
    "centerY",
    "drawMode",
    "drawText",
    "fillStyle",
    "imageDirection",
    "imageOverlay",
    "innerRadius",
    "lineWidth",
    "outerRadius",
    "pointerAngle",
    "rotationAngle",
    "scaleFactor",
    "strokeStyle",
    "textAlignment",
    "textDirection",
    "textFillStyle",
    "textFontFamily",
    "textFontSize",
    "textFontWeight",
    "textLineWidth",
    "textMargin",
    "textOrientation",
    "textStrokeStyle",
];

// Winwheel keeps segments 1-indexed (slot 0 is unused) and takes its segment options as a 0-indexed array
// in the constructor, so the same `segments` option can be handed to both implementations.
function genSpinningWheelAndWinwheelFromProps(props: SpinningWheelProps & { segments?: { size?: number }[] }) {
    const spinningWheelCtx = new CanvasCtxMock();
    const spinningWheel = new SpinningWheel({ ...props }, false);
    spinningWheel.ctx = spinningWheelCtx;

    const winwheelCtx = new CanvasCtxMock();
    const winwheel = new Winwheel({ ...props, numSegments: props.numSegments ?? props.segments?.length }, false);
    winwheel.ctx = winwheelCtx;

    return { spinningWheel, spinningWheelCtx, winwheel, winwheelCtx };
}

const SEGMENT_LAYOUTS = [
    { name: "one segment", props: { numSegments: 1 } },
    { name: "equal segments (5)", props: { numSegments: 5 } },
    { name: "equal segments that do not divide 360 evenly (7)", props: { numSegments: 7 } },
    { name: "explicit sizes for some segments", props: { segments: [{ size: 90 }, {}, { size: 45 }, {}] } },
    {
        name: "explicit sizes covering the whole wheel",
        props: { segments: [{ size: 120 }, { size: 120 }, { size: 120 }] },
    },
];

describe("SpinningWheel primitive properties", () => {
    describe.each([
        ["defaults", { numSegments: 3 }],
        [
            "explicit values",
            {
                numSegments: 3,
                clearTheCanvas: false,
                drawText: false,
                fillStyle: "red",
                innerRadius: 7,
                lineWidth: 3,
                outerRadius: 100,
                pointerAngle: 45,
                rotationAngle: 30,
                scaleFactor: 0.5,
                strokeStyle: "blue",
                textAlignment: "inner",
                textDirection: "reversed",
                textFillStyle: "white",
                textFontFamily: "Courier",
                textFontSize: 12,
                textFontWeight: "normal",
                textLineWidth: 2,
                textMargin: 4,
                textOrientation: "curved",
                textStrokeStyle: "green",
            },
        ],
    ])("with %s", (_name, props) => {
        const { spinningWheel, winwheel } = genSpinningWheelAndWinwheelFromProps(props);

        it.each(WHEEL_PRIMITIVE_PROPERTIES)("matches Winwheel property %s", (propName) => {
            const spinningWheelProp = spinningWheel[propName];
            const winwheelProp = winwheel[propName];

            if (typeof spinningWheelProp === "number") {
                expect(spinningWheelProp).toBeCloseTo(winwheelProp);
            } else if (spinningWheelProp === undefined) {
                // The port uses `undefined` where Winwheel uses `null` for "not set".
                expect(winwheelProp ?? undefined).toBeUndefined();
            } else {
                expect(spinningWheelProp).toBe(winwheelProp);
            }
        });
    });
});

describe("SpinningWheel.updateSegmentSizes", () => {
    describe.each(SEGMENT_LAYOUTS)("with $name", ({ props }) => {
        const { spinningWheel, winwheel } = genSpinningWheelAndWinwheelFromProps(props);

        it("creates the same number of segments", () => {
            expect(spinningWheel.segments.length).toBe(winwheel.numSegments);
        });

        it("matches Winwheel's segment start and end angles", () => {
            spinningWheel.segments.forEach((segment, idx) => {
                const winwheelSegment = winwheel.segments[idx + 1];
                expect(segment.startAngle).toBeCloseTo(winwheelSegment.startAngle);
                expect(segment.endAngle).toBeCloseTo(winwheelSegment.endAngle);
            });
        });

        it("covers the full wheel without gaps or overlap", () => {
            expect(spinningWheel.segments[0].startAngle).toBe(0);
            spinningWheel.segments.slice(1).forEach((segment, idx) => {
                expect(segment.startAngle).toBeCloseTo(spinningWheel.segments[idx].endAngle);
            });
            expect(spinningWheel.segments.at(-1).endAngle).toBeCloseTo(360);
        });
    });
});

describe("SpinningWheel.getRotationPosition", () => {
    const rotationAngles = [
        -1081, -725, -720, -361, -360, -359, -180, -90, -1, 0, 1, 90, 180, 359, 360, 361, 720, 725, 1080.5,
    ];

    it.each(rotationAngles)("matches Winwheel for rotationAngle %d", (rotationAngle) => {
        const { spinningWheel, winwheel } = genSpinningWheelAndWinwheelFromProps({ numSegments: 4, rotationAngle });

        expect(spinningWheel.getRotationPosition()).toBeCloseTo(winwheel.getRotationPosition());
    });
});

describe("SpinningWheel.getChosenSegmentIdx", () => {
    const rotationAngles = [
        -725, -361, -360, -181, -90, -1, 0, 1, 44, 45, 46, 89, 90, 91, 179, 180, 270, 359, 360, 361, 725,
    ];
    const pointerAngles = [0, 90, 180, 270];

    describe.each(SEGMENT_LAYOUTS)("with $name", ({ props }) => {
        it.each(
            rotationAngles.flatMap((rotationAngle) =>
                pointerAngles.map((pointerAngle) => [rotationAngle, pointerAngle])
            )
        )(
            "matches Winwheel.getIndicatedSegmentNumber() for rotationAngle %d and pointerAngle %d",
            (rotationAngle, pointerAngle) => {
                const { spinningWheel, winwheel } = genSpinningWheelAndWinwheelFromProps({
                    ...props,
                    pointerAngle,
                    rotationAngle,
                });

                // Winwheel's segments are 1-indexed, the port's are 0-indexed.
                expect(spinningWheel.getChosenSegmentIdx()).toBe(winwheel.getIndicatedSegmentNumber() - 1);
            }
        );
    });

    it("returns null when there are no segments", () => {
        const { spinningWheel } = genSpinningWheelAndWinwheelFromProps({ numSegments: 0 });

        expect(spinningWheel.getChosenSegmentIdx()).toBeNull();
    });
});

describe("SpinningWheel.draw", () => {
    describe.each(SEGMENT_LAYOUTS)("with $name", ({ props }) => {
        const { spinningWheel, spinningWheelCtx, winwheel, winwheelCtx } = genSpinningWheelAndWinwheelFromProps({
            ...props,
            centerX: 100,
            centerY: 100,
            outerRadius: 90,
            drawText: false,
            clearTheCanvas: false,
            rotationAngle: 25,
        });
        spinningWheel.canvas = { width: 200, height: 200 };
        winwheel.canvas = { width: 200, height: 200 };

        spinningWheel.draw();
        winwheel.draw(false);

        compareCtxMockMethodCalls(spinningWheelCtx, winwheelCtx, "matches Winwheel.draw() calls to ctx.%s");
    });
});

describe("Segment.draw", () => {
    describe.each([
        ["with no inner radius", 0],
        ["with an inner radius", 5],
    ])("%s", (_name, innerRadius) => {
        const segment = new Segment({});
        // A bare Segment defaults to a zero-width wedge; give it the same 0-360 arc Winwheel computes for one segment.
        segment.startAngle = 0;
        segment.endAngle = 360;

        const drawSegmentProps = {
            centerX: 0,
            centerY: 0,
            fillStyle: "red",
            innerRadius,
            lineWidth: 1,
            outerRadius: 50,
            rotationAngle: 25,
            scaleFactor: 1,
            strokeStyle: "black",
        };
        const segmentCtx = new CanvasCtxMock();
        const winwheelCtx = new CanvasCtxMock();
        const winwheel = new Winwheel({ ...drawSegmentProps, numSegments: 1 }, false);
        winwheel.ctx = winwheelCtx;

        segment.draw({ ...drawSegmentProps, ctx: segmentCtx });
        winwheel.drawSegments();

        compareCtxMockMethodCalls(segmentCtx, winwheelCtx, "matches Winwheel.drawSegments() calls to ctx.%s");
    });
});

describe("SpinningWheel responsive resize", () => {
    const CANVAS_WIDTH = 600;
    const CANVAS_HEIGHT = 400;
    let wheel: SpinningWheel;
    let canvas: HTMLCanvasElement;

    function resizeWindowTo(innerWidth: number): void {
        Object.defineProperty(window, "innerWidth", { configurable: true, writable: true, value: innerWidth });
        window.dispatchEvent(new Event("resize"));
    }

    beforeEach(() => {
        document.body.innerHTML = `<canvas id="wheel" width="${CANVAS_WIDTH}" height="${CANVAS_HEIGHT}"></canvas>`;
        canvas = document.getElementById("wheel") as HTMLCanvasElement;
        vi.spyOn(canvas, "getContext").mockReturnValue(new CanvasCtxMock());

        wheel = new SpinningWheel(
            {
                canvasId: "wheel",
                numSegments: 3,
                drawText: false,
                responsive: { enabled: true, margin: 0, minWidth: 100, scaleHeight: true, minHeight: 80 },
            },
            false
        );
    });

    afterEach(() => {
        wheel.destroy();
        document.body.innerHTML = "";
    });

    it("shrinks the canvas and scales the wheel when the window gets narrower", () => {
        resizeWindowTo(300);

        expect(canvas.width).toBe(300);
        expect(canvas.height).toBe(CANVAS_HEIGHT * 0.5);
        expect(wheel.scaleFactor).toBe(0.5);
    });

    it("grows the canvas back to its original size after shrinking", () => {
        resizeWindowTo(300);
        resizeWindowTo(2000);

        expect(canvas.width).toBe(CANVAS_WIDTH);
        expect(canvas.height).toBe(CANVAS_HEIGHT);
        expect(wheel.scaleFactor).toBe(1);
    });

    it("restores the original size when the window width exactly equals the canvas width", () => {
        resizeWindowTo(300);
        resizeWindowTo(CANVAS_WIDTH);

        expect(canvas.width).toBe(CANVAS_WIDTH);
        expect(wheel.scaleFactor).toBe(1);
    });

    it("never shrinks below minWidth or minHeight", () => {
        resizeWindowTo(10);

        expect(canvas.width).toBe(100);
        expect(canvas.height).toBe(80);
        expect(wheel.scaleFactor).toBeCloseTo(100 / CANVAS_WIDTH);
    });

    it("redraws the wheel after resizing", () => {
        const ctx = wheel.ctx;
        ctx.arc.mockClear();

        resizeWindowTo(300);

        expect(ctx.arc).toHaveBeenCalled();
    });

    it("stops responding to window resizes once destroyed", () => {
        wheel.destroy();

        resizeWindowTo(300);

        expect(canvas.width).toBe(CANVAS_WIDTH);
        expect(wheel.scaleFactor).toBe(1);
    });
});
