import { describe, expect, it } from "vitest";

import { SpinningWheel } from "@/components/spinning-wheel/spinningWheel";
import type { DrawMode } from "@/components/spinning-wheel/spinningWheel";
import type {
    CssFontWeight,
    ImageDirection,
    TextAlignment,
    TextDirection,
    TextOrientation,
} from "@/components/spinning-wheel/segment";

describe("SpinningWheel", () => {
    const propStaticDefaults = {
        clearTheCanvas: true,
        drawMode: "code",
        imageDirection: "N",
        imageOverlay: false,
        innerRadius: 0,
        lineWidth: 1,
        pointerAngle: 0,
        responsiveState: {
            enabled: false,
            margin: 40,
            minHeight: 0,
            minWidth: 0,
            scaleHeight: false,
            setResponsiveCallbacks: false,
        },
        rotationAngle: 0,
        scaleFactor: 1,
        textAlignment: "center",
        textDirection: "normal",
        textFillStyle: "black",
        textFontSize: 20,
        textFontWeight: "bold",
        textLineWidth: 1,
        textOrientation: "horizontal",
    };
    describe.each([
        ["clearTheCanvas", { clearTheCanvas: false }],
        ["drawMode", { drawMode: "image" as DrawMode }],
        ["drawText", { drawText: false }],
        ["fillStyle", { fillStyle: "red" }],
        ["imageDirection", { imageDirection: "S" as ImageDirection }],
        ["imageOverlay", { imageOverlay: true }],
        ["innerRadius", { innerRadius: 5 }],
        ["lineWidth", { lineWidth: 3 }],
        ["outerRadius", { outerRadius: 12 }],
        ["pointerAngle", { pointerAngle: 79 }],
        ["responsive", { responsive: { enabled: true } }],
        ["rotationAngle", { rotationAngle: 53 }],
        ["scaleFactor", { scaleFactor: 2 }],
        ["strokeStyle", { strokeStyle: "black" }],
        ["textAlignment", { textAlignment: "left" as TextAlignment }],
        ["textDirection", { textDirection: "reversed" as TextDirection }],
        ["textFillStyle", { textFillStyle: "red" }],
        ["textFontFamily", { textFontFamily: "Times New Roman" }],
        ["textFontSize", { textFontSize: 14 }],
        ["textFontWeight", { textFontWeight: "normal" as CssFontWeight }],
        ["textLineWidth", { textLineWidth: 4 }],
        ["textMargin", { textMargin: 8.2 }],
        ["textOrientation", { textOrientation: "vertical" as TextOrientation }],
        ["textStrokeStyle", { textStrokeStyle: "black" }],
    ])("when %s provided to constructor", (_propName, props) => {
        it("sets properties from props and defaults", () => {
            /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
             * Required so tsc does not complain about accessing properties not explicitly set in props.
             **/
            const expected: any = { ...propStaticDefaults, ...props };
            // merge responsive prop into expected responsiveState
            if (expected.responsive) {
                expected.responsiveState = { ...propStaticDefaults.responsiveState, ...expected.responsive };
                delete expected.responsive;
            }
            /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
             * Required so tsc does not complain about accessing private properties.
             **/
            const wheel: any = new SpinningWheel(props, false);

            expect(wheel.animation).not.toBeUndefined();
            expect(wheel.canvas).toBeUndefined();
            expect(wheel.ctx).toBeUndefined();
            expect(wheel.clearTheCanvas).toBe(expected.clearTheCanvas);
            expect(wheel.centerX).toBeUndefined();
            expect(wheel.centerY).toBeUndefined();
            expect(wheel.drawMode).toBe(expected.drawMode);
            expect(wheel.drawText).toBe(expected.drawText ?? (wheel.drawMode === "image" ? false : true));
            expect(wheel.fillStyle).toBe(expected.fillStyle ?? (wheel.drawMode === "image" ? undefined : "silver"));
            expect(wheel.imageDirection).toBe(expected.imageDirection);
            expect(wheel.imageOverlay).toBe(expected.imageOverlay);
            expect(wheel.innerRadius).toBe(expected.innerRadius);
            expect(wheel.lineWidth).toBe(expected.lineWidth);
            expect(wheel.outerRadius).toBe(expected.outerRadius);
            expect(wheel.pins).toBeUndefined();
            expect(wheel.pointerAngle).toBe(expected.pointerAngle);
            expect(wheel.pointerGuide).not.toBeUndefined();
            expect(wheel.responsiveState.enabled).toBe(expected.responsiveState.enabled);
            expect(wheel.responsiveState.margin).toBeCloseTo(expected.responsiveState.margin);
            expect(wheel.responsiveState.minHeight).toBeCloseTo(expected.responsiveState.minHeight);
            expect(wheel.responsiveState.minWidth).toBeCloseTo(expected.responsiveState.minWidth);
            expect(wheel.responsiveState.scaleHeight).toBe(expected.responsiveState.scaleHeight);
            expect(wheel.responsiveState.setResponsiveCallbacks).toBe(expected.responsiveState.setResponsiveCallbacks);
            expect(wheel.rotationAngle).toBe(expected.rotationAngle);
            expect(wheel.scaleFactor).toBe(expected.scaleFactor);
            expect(wheel.segments.length).toBe(0);
            expect(wheel.strokeStyle).toBe(expected.strokeStyle || (wheel.drawMode === "image" ? "red" : "black"));
            expect(wheel.textAlignment).toBe(expected.textAlignment);
            expect(wheel.textDirection).toBe(expected.textDirection);
            expect(wheel.textFillStyle).toBe(expected.textFillStyle);
            expect(wheel.textFontSize).toBe(expected.textFontSize);
            expect(wheel.textFontWeight).toBe(expected.textFontWeight);
            expect(wheel.textLineWidth).toBe(expected.textLineWidth);
            expect(wheel.textMargin).toBe(expected.textMargin ?? wheel.textFontSize / 1.7);
            expect(wheel.textOrientation).toBe(expected.textOrientation);
            expect(wheel.textStrokeStyle).toBe(expected.textStrokeStyle);
            expect(wheel.wheelImage).toBeUndefined();
        });
    });
});
