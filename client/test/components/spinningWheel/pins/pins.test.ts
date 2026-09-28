import { CanvasCtxMock } from "test/components/spinningWheel/canvasCtxMock";
import { describe, expect, it } from "vitest";
import { Pins } from "@/components/spinningWheel/pins";

describe("Pins", () => {
    const propDefaults = {
        fillStyle: "grey",
        lineWidth: 1,
        margin: 3,
        number: 36,
        outerRadius: 3,
        responsive: false,
        strokeStyle: "black",
        visible: true,
    };
    describe.each([
        ["fillStyle", { fillStyle: "black" }],
        ["lineWidth", { lineWidth: 5 }],
        ["margin", { margin: 10 }],
        ["number", { number: 25 }],
        ["outerRadius", { outerRadius: 5 }],
        ["responsive", { responsive: true }],
        ["strokeStyle", { strokeStyle: "red" }],
        ["visible", { visible: false }],
        [
            "all props",
            {
                fillStyle: "black",
                lineWidth: 5,
                margin: 10,
                number: 25,
                outerRadius: 5,
                responsive: true,
                strokeStyle: "red",
                visible: false,
            },
        ],
    ])("when %s provided to constructor", (_propName, props) => {
        it("sets properties from props and defaults", () => {
            const expected = { ...propDefaults, ...props };
            const pins = new Pins(props);

            expect(pins.fillStyle).toBe(expected.fillStyle);
            expect(pins.lineWidth).toBe(expected.lineWidth);
            expect(pins.margin).toBe(expected.margin);
            expect(pins.number).toBe(expected.number);
            expect(pins.outerRadius).toBe(expected.outerRadius);
            expect(pins.responsive).toBe(expected.responsive);
            expect(pins.strokeStyle).toBe(expected.strokeStyle);
            expect(pins.visible).toBe(expected.visible);
        });
    });

    const defaultDrawProps = {
        centerX: 0,
        centerY: 0,
        outerRadius: 50,
        rotationAngle: 25,
        scaleFactor: 1,
    };
    describe.each([
        ["when pins are not visible", { number: 5, visible: false }],
        ["when pins are visible and but no pins", { number: 0, visible: true }],
    ])("%s", (_testName, props) => {
        const pins = new Pins(props);
        /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
         * Required so tsc does not complain about accessing properties on ctx not explicitly defined.
         **/
        const ctx: any = new CanvasCtxMock();
        const drawProps = {
            ...defaultDrawProps,
            // biome-ignore lint/suspicious/noTsIgnore: ctx is typed any here, so @ts-expect-error would be reported unused
            //@ts-ignore
            ctx: ctx,
        };

        pins.draw(drawProps);

        it.each(Object.values(ctx))("ctx.%s is not called", (method) => {
            expect(method).not.toHaveBeenCalled();
        });
    });

    describe("when pins are visible and at least one pin", () => {
        it("draws the pin", () => {
            const pins = new Pins({ number: 25, visible: true });
            /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
             * Required so tsc does not complain about accessing properties on ctx not explicitly defined.
             **/
            const ctx: any = new CanvasCtxMock();
            const drawProps = {
                ...defaultDrawProps,
                // biome-ignore lint/suspicious/noTsIgnore: ctx is typed any here, so @ts-expect-error would be reported unused
                //@ts-ignore
                ctx: ctx,
            };

            pins.draw(drawProps);

            expect(ctx.arc).toHaveBeenCalled();
            expect(ctx.beginPath).toHaveBeenCalled();
            expect(ctx.fill).toHaveBeenCalled();
            expect(ctx.restore).toBeCalledTimes(pins.number);
            expect(ctx.rotate).toHaveBeenCalled();
            expect(ctx.save).toBeCalledTimes(pins.number);
            expect(ctx.stroke).toHaveBeenCalled();
            expect(ctx.translate).toHaveBeenCalled();
            // This works because we mock ctx.restore() so the context state persists
            expect(ctx.fillStyle).toBe(pins.fillStyle);
            expect(ctx.lineWidth).toBe(pins.lineWidth);
            expect(ctx.strokeStyle).toBe(pins.strokeStyle);
        });
    });
});
