import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { Animation } from "@/components/spinningWheel/animation";
import type {
    AnimationDirection,
    AnimationProps,
    AnimationType,
    SegmentWithIdx,
    SetForTypeProps,
} from "@/components/spinningWheel/animation";
import type { SpinToStopTestContext } from "./spinToStopTestContext";

describe("Animation", () => {
    const propDefaults = {
        direction: "clockwise" as AnimationDirection,
        duration: 10,
        type: "spinOngoing" as AnimationType,
        yoyo: false,
    };
    describe.each([
        [
            "callbackAfter",
            {
                callbackAfter: () => {
                    console.log("callbackAfter");
                },
            },
        ],
        [
            "callbackBefore",
            {
                callbackBefore: () => {
                    console.log("callbackBefore");
                },
            },
        ],
        [
            "callbackFinished",
            {
                callbackFinished: (_segmentWithIdx: SegmentWithIdx | null) => {
                    console.log("callbackFinished");
                },
            },
        ],
        ["clearTheCanvas", { clearTheCanvas: true }],
        ["direction", { direction: "anti-clockwise" as AnimationDirection }],
        ["duration", { duration: 50 }],
        ["easing", { easing: "Power2.easeInOut" }],
        ["propertyName", { propertyName: "rotationAngle" }],
        ["propertyValue", { propertyValue: 37 }],
        ["repeat", { repeat: 12 }],
        ["spins", { spins: 5 }],
        ["stopAngle", { stopAngle: 90 }],
        ["type", { type: "spinToStop" as AnimationType }],
        ["yoyo", { yoyo: true }],
    ])("when %s provided to constructor", (_propName, props) => {
        it("sets properties from props and defaults", () => {
            /* eslint-disable-next-line @typescript-eslint/no-explicit-any --
             * Required so tsc does not complain about accessing properties not explicitly set in props.
             **/
            const expected: any = { ...propDefaults, ...props };
            const animation = new Animation(props);

            expect(animation.callbackAfter).toBe(expected.callbackAfter);
            expect(animation.callbackBefore).toBe(expected.callbackBefore);
            expect(animation.callbackFinished).toBe(expected.callbackFinished);
            expect(animation.clearTheCanvas).toBe(expected.clearTheCanvas);
            expect(animation.direction).toBe(expected.direction);
            expect(animation.duration).toBe(expected.duration);
            expect(animation.easing).toBe(expected.easing);
            expect(animation.propertyName).toBe(expected.propertyName);
            expect(animation.propertyValue).toBe(expected.propertyValue);
            expect(animation.repeat).toBe(expected.repeat);
            expect(animation.spins).toBe(expected.spins);
            expect(animation.stopAngle).toBe(expected.stopAngle);
            expect(animation.type).toBe(expected.type);
            expect(animation.yoyo).toBe(expected.yoyo);
        });
    });
});

function validateCommonProps(animation: Animation, props?: AnimationProps): void {
    const _props = props || {};

    expect(animation.propertyName).toBe("rotationAngle");
    expect(animation.spins).toBe(_props.spins ?? 5);
}

describe("Animation.setCommonPropsForType", () => {
    describe.each([
        ["when props are empty", {}],
        ["when propertyName and spins are provided in props", { propertyName: "outerRadius", spins: 10 }],
    ])("%s", (_testName, props) => {
        it("sets rotationAngle and spins properties", () => {
            const animation = new Animation(props);
            animation.setCommonPropsForType();
            validateCommonProps(animation, props);
        });

        it("is idempotent", () => {
            const animation = new Animation(props);
            for (let _idx = 0; _idx < 3; _idx++) {
                animation.setCommonPropsForType();
                validateCommonProps(animation, props);
            }
        });
    });
});

function validatePropsForSpinOngoing(animation: Animation, props?: AnimationProps): void {
    const _props = props || {};

    validateCommonProps(animation, _props);
    expect(animation.repeat).toBe(_props.repeat ?? -1);
    expect(animation.easing).toBe(_props.easing || "Linear.easeNone");
    expect(animation.yoyo).toBe(_props.yoyo ?? false);
    if (animation.direction === "clockwise") {
        expect(animation.propertyValue).toBe((_props.spins ?? 5) * 360);
    } else {
        expect(animation.propertyValue).toBe(-((_props.spins ?? 5) * 360));
    }
}

describe("Animation.setPropsForSpinOngoing", () => {
    const defaultProps = {
        spins: 12,
        repeat: 3,
        easing: "Linear.easeInOut",
        yoyo: true,
        propertyName: "outerRadius",
        propertyValue: 70,
    };
    describe.each([
        ["when props are empty", {}],
        ["when props are not empty and direction is clockwise", defaultProps],
        [
            "when props are not empty and direction is anti-clockwise",
            { ...defaultProps, direction: "anti-clockwise" as AnimationDirection },
        ],
    ])("%s", (_testName, props) => {
        it("sets properties correctly", () => {
            const animation = new Animation(props);

            animation.setPropsForSpinOngoing();
            validatePropsForSpinOngoing(animation, props);
        });

        it("is idempotent", () => {
            const animation = new Animation(props);

            for (let _idx = 0; _idx < 3; _idx++) {
                animation.setPropsForSpinOngoing();
                validatePropsForSpinOngoing(animation, props);
            }
        });
    });
});

function validatePropsForSpinToStop(
    animation: Animation,
    props?: AnimationProps
): (drawProps: SetForTypeProps) => void {
    return (setProps: SetForTypeProps): void => {
        const _props = props || {};

        validateCommonProps(animation, _props);
        expect(animation.repeat).toBe(_props.repeat ?? 0);
        expect(animation.easing).toBe(_props.easing || "Power3.easeOut");
        expect(animation.yoyo).toBe(_props.yoyo ?? false);
        // Math.random is mocked to return 1 for this suite; with the corrected
        // `Math.floor(Math.random() * 360)` formula (see animation.ts), that yields 360,
        // not upstream Winwheel's 359 (see animation.integ.test.ts for why this port
        // intentionally diverges from the oracle here).
        const stopAngle = _props.stopAngle === undefined ? 360 : 360 - _props.stopAngle + setProps.pointerAngle;
        const spins = _props.spins ?? 5;
        if (animation.direction === "clockwise") {
            expect(animation.propertyValue).toBe(spins * 360 + stopAngle);
        } else {
            expect(animation.propertyValue).toBe(-(spins * 360) - (360 - stopAngle));
        }
    };
}

describe("Animation.setPropsForSpinToStop", () => {
    //@ts-ignore
    beforeEach<SpinToStopTestContext>((ctx) => {
        //@ts-ignore
        ctx.nativeMathRandom = Math.random;
        //@ts-ignore
        ctx.mathRandomMock = vi.spyOn(Math, "random");
    });

    //@ts-ignore
    afterEach<SpinToStopTestContext>(({ nativeMathRandom }) => {
        vi.resetAllMocks();
        Math.random = nativeMathRandom;
    });

    const defaultProps = {
        spins: 12,
        repeat: 3,
        easing: "Linear.easeInOut",
        yoyo: true,
        propertyName: "outerRadius",
        propertyValue: 70,
        stopAngle: 30,
    };
    const defaultSetProps = { pointerAngle: 50 };
    describe.each([
        ["when props are empty", {}, defaultSetProps],
        ["when props are not empty and direction is clockwise", defaultProps, defaultSetProps],
        [
            "when props are not empty and direction is anti-clockwise",
            { ...defaultProps, direction: "anti-clockwise" as AnimationDirection },
            defaultSetProps,
        ],
    ])("%s", (_testName, props, setProps) => {
        //@ts-ignore
        it<SpinToStopTestContext>("sets properties correctly", ({ mathRandomMock }) => {
            const animation = new Animation(props);

            mathRandomMock.mockImplementationOnce(() => 1);
            animation.setPropsForSpinToStop(setProps);
            validatePropsForSpinToStop(animation, props)(setProps);
        });

        //@ts-ignore
        it<SpinToStopTestContext>("is idempotent", ({ mathRandomMock }) => {
            const animation = new Animation(props);

            mathRandomMock.mockImplementation(() => 1);
            for (let _idx = 0; _idx < 3; _idx++) {
                animation.setPropsForSpinToStop(setProps);
                validatePropsForSpinToStop(animation, props)(setProps);
            }
        });
    });
});

function validatePropsForSpinAndBack(animation: Animation, props?: AnimationProps): void {
    const _props = props || {};

    validateCommonProps(animation, _props);
    expect(animation.repeat).toBe(_props.repeat ?? 1);
    expect(animation.easing).toBe(_props.easing || "Power2.easeInOut");
    expect(animation.yoyo).toBe(_props.yoyo ?? false);
    const spins = _props.spins ?? 5;
    const stopAngle = _props.stopAngle === undefined ? 0 : 360 - _props.stopAngle;
    if (animation.direction === "clockwise") {
        expect(animation.propertyValue).toBe(spins * 360 + stopAngle);
    } else {
        expect(animation.propertyValue).toBe(-(spins * 360) - (360 - stopAngle));
    }
}

describe("Animation.setPropsForSpinAndBack", () => {
    const defaultProps = {
        spins: 12,
        repeat: 3,
        easing: "Linear.easeInOut",
        yoyo: true,
        propertyName: "outerRadius",
        propertyValue: 70,
        stopAngle: 30,
    };
    describe.each([
        ["when props are empty", {}],
        ["when props are not empty and direction is clockwise", defaultProps],
        [
            "when props are not empty and direction is anti-clockwise",
            { ...defaultProps, direction: "anti-clockwise" as AnimationDirection },
        ],
    ])("%s", (_testName, props) => {
        it("sets properties correctly", () => {
            const animation = new Animation(props);

            animation.setPropsForSpinAndBack();
            validatePropsForSpinAndBack(animation, props);
        });

        it("is idempotent", () => {
            const animation = new Animation(props);

            for (let _idx = 0; _idx < 3; _idx++) {
                animation.setPropsForSpinAndBack();
                validatePropsForSpinAndBack(animation, props);
            }
        });
    });
});

describe("Animation.setPropsForType", () => {
    //@ts-ignore
    beforeEach<SpinToStopTestContext>((ctx) => {
        //@ts-ignore
        ctx.nativeMathRandom = Math.random;
        //@ts-ignore
        ctx.mathRandomMock = vi.spyOn(Math, "random");
    });

    //@ts-ignore
    afterEach<SpinToStopTestContext>(({ nativeMathRandom }) => {
        vi.resetAllMocks();
        Math.random = nativeMathRandom;
    });

    const setProps = { pointerAngle: 50 };
    describe.each([
        [
            "spinOngoing",
            (animation: Animation, props: AnimationProps, _setProps: SetForTypeProps) => {
                validatePropsForSpinOngoing(animation, props);
            },
        ],
        [
            "spinToStop",
            (animation: Animation, props: AnimationProps, setProps: SetForTypeProps) => {
                validatePropsForSpinToStop(animation, props)(setProps);
            },
        ],
        [
            "spinAndBack",
            (animation: Animation, props: AnimationProps, _setProps: SetForTypeProps) => {
                validatePropsForSpinAndBack(animation, props);
            },
        ],
    ])("when type is %s", (type, validate) => {
        //@ts-ignore
        it<SpinToStopTestContext>("sets properties correctly", ({ mathRandomMock }) => {
            const props = { type: type as AnimationType };
            const animation = new Animation(props);

            if (type === "spinToStop") {
                mathRandomMock.mockImplementationOnce(() => 1);
            }
            animation.setPropsForType(setProps);
            validate(animation, props, setProps);
        });
    });
});
