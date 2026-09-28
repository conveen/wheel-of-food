import { CanvasCtxMock } from "test/components/spinningWheel/canvasCtxMock";
import { describe, expect, it } from "vitest";
import { PointerGuide } from "@/components/spinningWheel/pointerGuide";

describe("PointerGuide", () => {
    const propDefaults = {
        lineWidth: 3,
        strokeStyle: "red",
        visible: false,
    };
    describe.each([
        ["lineWidth", { lineWidth: 5 }],
        ["strokeStyle", { strokeStyle: "black" }],
        ["visible", { visible: true }],
        ["all props", { lineWidth: 5, strokeStyle: "black", visible: true }],
    ])("when %s provided to constructor", (_propName, props) => {
        it("sets properties from props and defaults", () => {
            const expected = { ...propDefaults, ...props };
            const pointerGuide = new PointerGuide(props);

            expect(pointerGuide.lineWidth).toBe(expected.lineWidth);
            expect(pointerGuide.strokeStyle).toBe(expected.strokeStyle);
            expect(pointerGuide.visible).toBe(expected.visible);
        });
    });

    const defaultDrawProps = {
        centerX: 0,
        centerY: 0,
        outerRadius: 50,
        pointerAngle: 5,
        scaleFactor: 1,
    };
    describe("when pointerGuide is not visible", () => {
        const ctx = new CanvasCtxMock();
        const pointerGuide = new PointerGuide({});

        pointerGuide.draw({
            ...defaultDrawProps,
            //@ts-expect-error
            ctx: ctx,
        });

        it.each(Object.values(ctx))("ctx.%s is not called", (method) => {
            expect(method).not.toHaveBeenCalled();
        });
    });

    describe("when pointerGuide is visible", () => {
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
         * Required so tsc does not complain about accessing properties on ctx not explicitly defined.
         **/
        const ctx: any = new CanvasCtxMock();
        const pointerGuide = new PointerGuide({ visible: true });

        pointerGuide.draw({
            ...defaultDrawProps,
            // biome-ignore lint/suspicious/noTsIgnore: ctx is typed any here, so @ts-expect-error would be reported unused
            //@ts-ignore
            ctx: ctx,
        });

        it("draws the pointer guide", () => {
            expect(ctx.beginPath).toHaveBeenCalled();
            expect(ctx.lineTo).toHaveBeenCalled();
            expect(ctx.moveTo).toHaveBeenCalled();
            expect(ctx.restore).toHaveBeenCalledOnce();
            expect(ctx.rotate).toHaveBeenCalled();
            expect(ctx.save).toHaveBeenCalledOnce();
            expect(ctx.stroke).toHaveBeenCalled();
            expect(ctx.translate).toHaveBeenCalled();
            // This works because we mock ctx.restore() so the context state persists
            expect(ctx.strokeStyle).toBe(pointerGuide.strokeStyle);
            expect(ctx.lineWidth).toBe(pointerGuide.lineWidth);
        });
    });
});
