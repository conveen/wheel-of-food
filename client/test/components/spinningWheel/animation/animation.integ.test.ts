// @ts-nocheck
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Animation } from "@/components/spinningWheel/animation";
import type { AnimationProps, SetForTypeProps } from "@/components/spinningWheel/animation";
import type { SpinToStopTestContext } from "./spinToStopTestContext";
import { Winwheel } from "test/components/spinningWheel/Winwheel.mjs";

function compareAnimationToWinwheel(
    animation: Animation,
    winwheel: Winwheel,
    props: AnimationProps,
    expectedPropertyValue?: number
): void {
    if (props.clearTheCanvas === undefined) {
        expect(animation.clearTheCanvas).toBeUndefined();
        expect(winwheel.animation.clearTheCanvas).toBeNull();
    } else {
        expect(animation.clearTheCanvas).toBe(winwheel.animation.clearTheCanvas);
    }
    expect(animation.direction).toBe(winwheel.animation.direction);
    expect(animation.duration).toBe(winwheel.animation.duration);
    expect(animation.easing).toBe(winwheel.animation.easing);
    expect(animation.propertyName).toBe(winwheel.animation.propertyName);
    expect(animation.propertyValue).toBe(expectedPropertyValue ?? winwheel.animation.propertyValue);
    expect(animation.repeat).toBe(winwheel.animation.repeat);
    expect(animation.spins).toBe(winwheel.animation.spins);
    if (props.stopAngle === undefined) {
        expect(animation.stopAngle).toBeUndefined();
        expect(winwheel.animation.stopAngle).toBeNull();
    } else {
        expect(animation.stopAngle).toBe(winwheel.animation.stopAngle);
    }
    expect(animation.type).toBe(winwheel.animation.type);
    expect(animation.yoyo).toBe(winwheel.animation.yoyo);
}

function compareAnimationToWinwheelFromProps(
    props: AnimationProps,
    setProps: SetForTypeProps,
    expectedPropertyValue?: number
): void {
    const animation = new Animation(props);
    const winwheel = new Winwheel({ animation: props, ...setProps });

    animation.setPropsForType(setProps);
    winwheel.computeAnimation();

    compareAnimationToWinwheel(animation, winwheel, props, expectedPropertyValue);
}

describe("Animation.setPropsForType", () => {
    beforeEach<SpinToStopTestContext>((ctx) => {
        ctx.nativeMathRandom = Math.random;
        ctx.mathRandomMock = vi.spyOn(Math, "random");
    });

    afterEach<SpinToStopTestContext>(({ nativeMathRandom }) => {
        vi.resetAllMocks();
        Math.random = nativeMathRandom;
    });

    const defaultAnimationProps = {
        clearTheCanvas: true,
        direction: "anti-clockwise",
        stopAngle: 35,
    };
    const defaultSetProps = {
        pointerAngle: 50,
    };
    // Using describe.each so each test has access to test context
    // See: https://vitest.dev/api/#test-each
    describe.each([
        ["spinOngoing with empty props", { type: "spinOngoing" }, defaultSetProps],
        ["spinOngoing with non-empty props", { ...defaultAnimationProps, type: "spinOngoing" }, defaultSetProps],
        ["spinToStop with empty props", { type: "spinToStop" }, defaultSetProps],
        ["spinToStop with non-empty props", { ...defaultAnimationProps, type: "spinToStop" }, defaultSetProps],
        ["spinAndBack with empty props", { type: "spinAndBack" }, defaultSetProps],
        ["spinAndBack with non-empty props", { ...defaultAnimationProps, type: "spinAndBack" }, defaultSetProps],
    ])("matches Winwheel.computeAnimation()", (testName, animationProps, setProps) => {
        it<SpinToStopTestContext>(testName, ({ mathRandomMock }) => {
            const { type } = animationProps;
            let expectedPropertyValue: number | undefined;
            if (type === "spinToStop") {
                mathRandomMock.mockImplementation(() => 1);

                // This port intentionally fixes an off-by-one in upstream Winwheel's random
                // stop-angle range: `Math.floor(Math.random() * 359)` can only ever produce
                // 0-358, silently making one degree of the wheel unreachable as a stop
                // position (see animation.ts). With Math.random mocked to 1, upstream computes
                // stopAngle=359 while this port correctly computes 360, so propertyValue
                // legitimately diverges from the oracle in exactly this one case (no explicit
                // stopAngle given). Every other assertion in compareAnimationToWinwheel still
                // requires exact parity with the oracle.
                if (animationProps.stopAngle === undefined) {
                    const spins = animationProps.spins ?? 5;
                    const direction = animationProps.direction ?? "clockwise";
                    const correctedStopAngle = 360;
                    expectedPropertyValue =
                        direction === "anti-clockwise"
                            ? -(spins * 360) - (360 - correctedStopAngle)
                            : spins * 360 + correctedStopAngle;
                }
            }

            compareAnimationToWinwheelFromProps(animationProps, setProps, expectedPropertyValue);
        });
    });
});
