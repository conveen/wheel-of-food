import { expect, it, vi } from "vitest";

// Vitest 4+ requires `function` (not an arrow) for mocks invoked with `new`
export const CanvasCtxMock = vi.fn(() => ({
        arc: vi.fn(),
        arcTo: vi.fn(),
        beginPath: vi.fn(),
        bezierCurveTo: vi.fn(),
        clearRect: vi.fn(),
        clip: vi.fn(),
        closePath: vi.fn(),
        createConicGradient: vi.fn(),
        createImageData: vi.fn(),
        createLinearGradient: vi.fn(),
        createPattern: vi.fn(),
        createRadialGradient: vi.fn(),
        drawFocusIfNeeded: vi.fn(),
        drawImage: vi.fn(),
        ellipse: vi.fn(),
        fill: vi.fn(),
        fillRect: vi.fn(),
        fillText: vi.fn(),
        getContextAttributes: vi.fn(),
        getImageData: vi.fn(),
        getLineDash: vi.fn(),
        getTransform: vi.fn(),
        isContextLost: vi.fn(),
        isPointInPath: vi.fn(),
        isPointInStroke: vi.fn(),
        lineTo: vi.fn(),
        measureText: vi.fn(),
        moveTo: vi.fn(),
        putImageData: vi.fn(),
        quadraticCurveTo: vi.fn(),
        rect: vi.fn(),
        reset: vi.fn(),
        resetTransform: vi.fn(),
        restore: vi.fn(),
        rotate: vi.fn(),
        roundRect: vi.fn(),
        save: vi.fn(),
        scale: vi.fn(),
        scrollPathIntoView: vi.fn(),
        setLineDash: vi.fn(),
        setTransform: vi.fn(),
        stroke: vi.fn(),
        strokeRect: vi.fn(),
        strokeText: vi.fn(),
        transform: vi.fn(),
        translate: vi.fn(),
    }));

/* eslint-disable @typescript-eslint/no-explicit-any --
 * Required so tsc does not complain about accessing properties on ctx not explicitly defined.
 **/
export function compareCtxMockMethodCalls(ctxMockA: any, ctxMockB: any, testName: string): void {
    it.each(Object.entries(ctxMockA))(testName, (methodName, ctxMockAMethod: any) => {
        const ctxMockBMethod = ctxMockB[methodName];

        // Ignore non-function properties set on ctx
        if (typeof ctxMockAMethod === "function") {
            expect(ctxMockAMethod).not.toBeUndefined();
            expect(ctxMockBMethod).not.toBeUndefined();

            expect(ctxMockAMethod.called).toStrictEqual(ctxMockBMethod.called);
            expect(ctxMockAMethod.calls).toStrictEqual(ctxMockBMethod.calls);
        }
    });
}
/* eslint-enable @typescript-eslint/no-explicit-any */
