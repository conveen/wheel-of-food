/* This module is a TypeScript port of Winwheel.js (https://github.com/zarocknz/javascript-winwheel),
 * Copyright (c) 2012-2019 Douglas McKechie, licensed under the MIT License.
 * See client/test/components/spinningWheel/Winwheel.mjs for the original source and full license text.
 */
import gsap from "gsap";

import type { Segment } from "./segment";
import * as utils from "./utils";
import type { VoidFunc } from "./utils";

export type AnimationType = "spinOngoing" | "spinToStop" | "spinAndBack" | "custom";

export type AnimationDirection = "clockwise" | "anti-clockwise";

export interface SegmentWithIdx {
    idx: number;
    segment: Segment;
}

export interface SetForTypeProps {
    pointerAngle: number;
}

export interface AnimationProps {
    callbackAfter?: VoidFunc;
    callbackBefore?: VoidFunc;
    callbackFinished?: (segmentWithIdx: SegmentWithIdx | null) => void;
    clearTheCanvas?: boolean;
    direction?: AnimationDirection;
    duration?: number;
    easing?: string;
    propertyName?: keyof gsap.TweenVars;
    propertyValue?: number;
    repeat?: number;
    spins?: number;
    stopAngle?: number;
    type?: AnimationType;
    yoyo?: boolean;
}

export class Animation {
    public callbackAfter?: VoidFunc;
    public callbackBefore?: VoidFunc;
    public callbackFinished?: (segmentWithIdx: SegmentWithIdx | null) => void;
    public clearTheCanvas?: boolean;
    public direction: AnimationDirection;
    public duration: number;
    public easing?: string;
    public propertyName?: keyof gsap.TweenVars;
    public propertyValue?: number;
    public repeat?: number;
    public spins?: number;
    public stopAngle?: number;
    private tween?: gsap.core.Tween;
    public type: AnimationType;
    public yoyo: boolean;

    constructor(props: AnimationProps) {
        this.callbackAfter = props.callbackAfter;
        this.callbackBefore = props.callbackBefore;
        this.callbackFinished = props.callbackFinished;
        this.clearTheCanvas = props.clearTheCanvas;
        this.direction = props.direction || "clockwise";
        this.duration = props.duration ?? 10;
        this.easing = props.easing;
        this.propertyName = props.propertyName;
        this.propertyValue = props.propertyValue;
        this.repeat = props.repeat;
        this.spins = props.spins;
        this.stopAngle = props.stopAngle;
        this.type = props.type || "spinOngoing";
        this.yoyo = props.yoyo ?? false;
    }

    public getTween(): gsap.core.Tween | undefined {
        return this.tween;
    }

    public hasTween(): boolean {
        return this.tween !== undefined;
    }

    public setTween(tween: gsap.core.Tween): void {
        if (this.tween) {
            this.tween.kill();
        }
        this.tween = tween;
    }

    public setCommonPropsForType(): void {
        this.propertyName = "rotationAngle";
        utils.setPropertyIfUndefined(this, "spins", 5);
    }

    public setPropsForSpinOngoing(): void {
        this.setCommonPropsForType();

        utils.setPropertyIfUndefined(this, "repeat", -1);
        utils.setPropertyIfUndefined(this, "easing", "Linear.easeNone");
        utils.setPropertyIfUndefined(this, "yoyo", false);

        this.propertyValue = this.spins! * 360;
        if (this.direction === "anti-clockwise") {
            this.propertyValue = -this.propertyValue;
        }
    }

    public setPropsForSpinToStop(props: SetForTypeProps): void {
        this.setCommonPropsForType();

        utils.setPropertyIfUndefined(this, "repeat", 0);
        utils.setPropertyIfUndefined(this, "easing", "Power3.easeOut");
        utils.setPropertyIfUndefined(this, "yoyo", false);

        const _stopAngle = utils.isUndefined(this.stopAngle)
            ? Math.floor(Math.random() * 360)
            : 360 - this.stopAngle! + props.pointerAngle;
        if (this.direction === "anti-clockwise") {
            this.propertyValue = -(this.spins! * 360) - (360 - _stopAngle);
        } else {
            this.propertyValue = this.spins! * 360 + _stopAngle;
        }
    }

    public setPropsForSpinAndBack(): void {
        this.setCommonPropsForType();

        utils.setPropertyIfUndefined(this, "repeat", 1);
        utils.setPropertyIfUndefined(this, "easing", "Power2.easeInOut");
        utils.setPropertyIfUndefined(this, "yoyo", true);

        const _stopAngle = utils.isUndefined(this.stopAngle) ? 0 : 360 - this.stopAngle!;
        if (this.direction === "anti-clockwise") {
            this.propertyValue = -(this.spins! * 360) - (360 - _stopAngle);
        } else {
            this.propertyValue = this.spins! * 360 + _stopAngle;
        }
    }

    setPropsForType(props: SetForTypeProps): void {
        if (this.type === "spinOngoing") {
            this.setPropsForSpinOngoing();
        } else if (this.type === "spinToStop") {
            this.setPropsForSpinToStop(props);
        } else if (this.type === "spinAndBack") {
            this.setPropsForSpinAndBack();
        }
    }
}
