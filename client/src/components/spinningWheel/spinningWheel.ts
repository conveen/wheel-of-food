/* This module is a TypeScript port of Winwheel.js (https://github.com/zarocknz/javascript-winwheel),
 * Copyright (c) 2012-2019 Douglas McKechie, licensed under the MIT License.
 * See client/test/components/spinningWheel/Winwheel.mjs for the original source and full license text.
 */
import gsap from "gsap";

import { Animation } from "./animation";
import type { AnimationProps, SegmentWithIdx } from "./animation";
import { Pins } from "./pins";
import type { PinsProps } from "./pins";
import { PointerGuide } from "./pointerGuide";
import type { PointerGuideProps } from "./pointerGuide";
import { Segment } from "./segment";
import type {
    CssFontWeight,
    ImageDirection,
    SegmentProps,
    TextAlignment,
    TextDirection,
    TextOrientation,
} from "./segment";
import * as utils from "./utils";

export type DrawMode = "code" | "image" | "segmentImage";

interface ResponsiveStateProps {
    enabled?: boolean;
    margin?: number;
    minHeight?: number;
    minWidth?: number;
    scaleHeight?: boolean;
}

interface ResponsiveState extends Required<ResponsiveStateProps> {
    canvasHeight?: number;
    canvasWidth?: number;
    setResponsiveCallbacks: boolean;
}

export interface SpinningWheelProps {
    animation?: AnimationProps;
    canvasId?: string;
    clearTheCanvas?: boolean;
    centerX?: number;
    centerY?: number;
    drawMode?: DrawMode;
    drawText?: boolean;
    fillStyle?: string;
    imageDirection?: ImageDirection;
    imageOverlay?: boolean;
    innerRadius?: number;
    lineWidth?: number;
    numSegments?: number;
    outerRadius?: number;
    pins?: PinsProps;
    pointerAngle?: number;
    pointerGuide?: PointerGuideProps;
    responsive?: ResponsiveStateProps;
    rotationAngle?: number;
    scaleFactor?: number;
    segments?: SegmentProps[];
    strokeStyle?: string;
    textAlignment?: TextAlignment;
    textDirection?: TextDirection;
    textFillStyle?: string;
    textFontFamily?: string;
    textFontSize?: number;
    textFontWeight?: CssFontWeight;
    textLineWidth?: number;
    textMargin?: number;
    textOrientation?: TextOrientation;
    textStrokeStyle?: string;
    wheelImage?: HTMLImageElement;
}

export class SpinningWheel {
    public animation: Animation;
    private boundResize?: () => void;
    private canvas?: HTMLCanvasElement;
    private ctx?: CanvasRenderingContext2D;
    public clearTheCanvas: boolean;
    public centerX?: number;
    public centerY?: number;
    public drawMode: DrawMode;
    public drawText: boolean;
    public fillStyle?: string;
    public imageDirection: ImageDirection;
    public imageOverlay: boolean;
    public innerRadius: number;
    public lineWidth: number;
    public outerRadius?: number;
    private pins?: Pins;
    public pointerAngle: number;
    private pointerGuide: PointerGuide;
    private responsiveState!: ResponsiveState;
    public rotationAngle: number;
    public scaleFactor: number;
    private segments!: Segment[];
    public strokeStyle: string;
    public textAlignment: TextAlignment;
    public textDirection: TextDirection;
    public textFillStyle: string;
    public textFontFamily: string;
    public textFontSize: number;
    public textFontWeight: CssFontWeight;
    public textLineWidth: number;
    public textMargin: number;
    public textOrientation: TextOrientation;
    public textStrokeStyle?: string;
    public wheelImage?: HTMLImageElement;

    constructor(props: SpinningWheelProps, drawWheel?: boolean) {
        this.animation = new Animation(props.animation || {});
        this.centerX = props.centerX;
        this.centerY = props.centerY;
        this.clearTheCanvas = props.clearTheCanvas ?? true;
        this.drawMode = props.drawMode || "code";
        this.drawText = props.drawText ?? (this.drawModeIsImage() ? false : true);
        this.fillStyle = props.fillStyle || (this.drawModeIsImage() ? undefined : "silver");
        this.imageDirection = props.imageDirection || "N";
        this.imageOverlay = props.imageOverlay ?? false;
        this.innerRadius = props.innerRadius ?? 0;
        this.lineWidth = props.lineWidth ?? 1;
        this.outerRadius = props.outerRadius;
        if (props.pins) {
            this.pins = new Pins(props.pins);
        }
        this.pointerAngle = props.pointerAngle ?? 0;
        this.pointerGuide = new PointerGuide(props.pointerGuide || {});
        this.rotationAngle = props.rotationAngle ?? 0;
        this.scaleFactor = props.scaleFactor ?? 1;
        this.strokeStyle = props.strokeStyle || (this.drawModeIsImage() ? "red" : "black");
        this.textAlignment = props.textAlignment || "center";
        this.textDirection = props.textDirection || "normal";
        this.textFillStyle = props.textFillStyle || "black";
        this.textFontFamily = props.textFontFamily || "Arial";
        this.textFontSize = props.textFontSize ?? 20;
        this.textFontWeight = props.textFontWeight || "bold";
        this.textLineWidth = props.textLineWidth ?? 1;
        this.textMargin = props.textMargin ?? this.textFontSize / 1.7;
        this.textOrientation = props.textOrientation || "horizontal";
        this.textStrokeStyle = props.textStrokeStyle;
        this.wheelImage = props.wheelImage;

        this.initializeSegments(props.numSegments, props.segments);
        this.initializeResponsiveState(props.responsive || {});
        if (props.canvasId) {
            this.setCanvasById(props.canvasId);
        }

        const computedDrawWheel = drawWheel ?? (this.drawModeIsImage() ? false : true);
        if (computedDrawWheel) {
            this.draw();
        }
    }

    private drawModeIsImage(): boolean {
        return this.drawMode === "image" || this.drawMode === "segmentImage";
    }

    private updateSegmentSizes(): void {
        const { arcUsed, numSet } = this.segments.reduce(
            (acc, nextSegment) => {
                if (nextSegment.size) {
                    acc.arcUsed += nextSegment.size;
                    acc.numSet++;
                }
                return acc;
            },
            { arcUsed: 0, numSet: 0 }
        );

        const arcRemaining = 360 - arcUsed;
        const degreesPerSegment = arcRemaining > 0 ? arcRemaining / (this.segments.length - numSet) : 0;

        let currentDegree = 0;
        this.segments.forEach((nextSegment) => {
            nextSegment.startAngle = currentDegree;
            currentDegree += nextSegment.size ? nextSegment.size : degreesPerSegment;
            nextSegment.endAngle = currentDegree;
        });
    }

    private initializeSegments(numSegments?: number, segments?: SegmentProps[]): void {
        if (segments) {
            this.segments = segments.map((props) => new Segment(props));
        } else {
            this.segments = Array(numSegments ?? 0)
                .fill(0)
                .map((_) => new Segment({}));
        }

        if (this.segments.length > 0) {
            this.updateSegmentSizes();
        }
    }

    private convertWindowCoordsToCanvas(x: number, y: number): { x: number; y: number } | null {
        if (this.canvas) {
            const boundingBox = this.canvas.getBoundingClientRect();

            return {
                x: Math.floor((x - boundingBox.left) * (this.canvas.width / boundingBox.width)),
                y: Math.floor((y - boundingBox.top) * (this.canvas.height / boundingBox.height)),
            };
        }

        return null;
    }

    private getRotationPosition(): number {
        if (this.rotationAngle >= 0) {
            return this.rotationAngle > 360
                ? this.rotationAngle - 360 * Math.floor(this.rotationAngle / 360)
                : this.rotationAngle;
        } else {
            return this.rotationAngle < -360
                ? 360 + (this.rotationAngle - 360 * Math.ceil(this.rotationAngle / 360))
                : 360 + this.rotationAngle;
        }
    }

    getSegmentIdxAt(x: number, y: number): number | null {
        if (this.hasDrawContext()) {
            const canvasCoords = this.convertWindowCoordsToCanvas(x, y)!;
            const scaledCenterX = this.centerX! * this.scaleFactor;
            const scaledCenterY = this.centerY! * this.scaleFactor;
            const scaledOuterRadius = this.outerRadius! * this.scaleFactor;
            const scaledInnerRadius = this.innerRadius * this.scaleFactor;

            let adjacentSideLength;
            let leftRight;
            if (canvasCoords.x > scaledCenterX) {
                adjacentSideLength = canvasCoords.x - scaledCenterX;
                leftRight = "R";
            } else {
                adjacentSideLength = scaledCenterX - canvasCoords.x;
                leftRight = "L";
            }

            let oppositeSideLength;
            let topBottom;
            if (canvasCoords.y > scaledCenterY) {
                oppositeSideLength = canvasCoords.y - scaledCenterY;
                topBottom = "B";
            } else {
                oppositeSideLength = scaledCenterY - canvasCoords.y;
                topBottom = "T";
            }

            const tanDegrees = (Math.atan(oppositeSideLength / adjacentSideLength) * 180) / Math.PI;
            const hypotenuseSideLength = Math.sqrt(Math.pow(oppositeSideLength, 2) + Math.pow(adjacentSideLength, 2));
            if (hypotenuseSideLength <= scaledInnerRadius || hypotenuseSideLength >= scaledOuterRadius) {
                return null;
            }

            let locationAngle;
            if (topBottom === "T") {
                locationAngle = leftRight === "R" ? Math.round(90 - tanDegrees) : Math.round(tanDegrees + 270);
            } else {
                locationAngle = leftRight === "R" ? Math.round(tanDegrees + 90) : Math.round(90 - tanDegrees + 180);
            }
            if (this.rotationAngle != 0) {
                locationAngle -= this.getRotationPosition();

                if (locationAngle < 0) {
                    locationAngle = 360 - Math.abs(locationAngle);
                }
            }

            for (let idx = 0; idx < this.segments.length; idx++) {
                const segment = this.segments[idx];
                if (locationAngle >= segment.startAngle && locationAngle <= segment.endAngle) {
                    return idx;
                }
            }
        }

        return null;
    }

    getSegmentAt(x: number, y: number): Segment | null {
        if (this.hasDrawContext()) {
            const segmentIdx = this.getSegmentIdxAt(x, y);
            if (segmentIdx !== null) {
                return this.segments[segmentIdx];
            }
        }

        return null;
    }

    getChosenSegmentIdx(): number | null {
        let relativeAngle = Math.floor(this.pointerAngle - this.getRotationPosition());
        if (relativeAngle < 0) {
            // Equivalent to 360 - Math.abs(relativeAngle) because relativeAngle is negative
            relativeAngle = 360 + relativeAngle;
        }

        for (let idx = 0; idx < this.segments.length; idx++) {
            const segment = this.segments[idx];
            if (relativeAngle >= segment.startAngle && relativeAngle <= segment.endAngle) {
                return idx;
            }
        }

        return null;
    }

    getChosenSegmentWithIdx(): SegmentWithIdx | null {
        const chosenSegmentIdx = this.getChosenSegmentIdx();
        if (chosenSegmentIdx !== null) {
            return {
                idx: chosenSegmentIdx,
                segment: this.segments[chosenSegmentIdx],
            };
        }

        return null;
    }

    addSegment(segmentProps?: SegmentProps, idx?: number): Segment {
        const segment = new Segment(segmentProps || {});
        const computedIdx = Math.min(idx ?? this.segments.length, this.segments.length);

        this.segments.splice(computedIdx, 0, segment);
        this.updateSegmentSizes();

        return segment;
    }

    setSegments(segments: SegmentProps[]): void {
        this.initializeSegments(0, segments);
    }

    changeImageForSegment(idx: number, image: string, imageDirection: ImageDirection): void {
        if (idx >= 0 && idx < this.segments.length) {
            this.segments[idx].changeImage(image, imageDirection, () => {
                const numLoadedSegments = this.segments.filter(
                    (segment) => !utils.isUndefined(segment.imgData?.height)
                ).length;
                if (numLoadedSegments === this.segments.length) {
                    this.draw();
                }
            });
        }
    }

    deleteSegment(idx?: number): void {
        const computedIdx = Math.min(idx ?? this.segments.length - 1, this.segments.length - 1);

        this.segments.splice(computedIdx, 1);
        this.updateSegmentSizes();
    }

    setCanvasById(canvasId: string): void {
        const canvas = document.getElementById(canvasId) as HTMLCanvasElement | null;

        if (canvas !== null) {
            this.canvas = canvas;

            const ctx = this.canvas.getContext("2d");
            if (ctx === null) {
                throw new Error("2d canvas context must be supported");
            }
            this.ctx = ctx;

            if (!this.centerX) {
                this.centerX = this.canvas.width / 2;
            }
            if (!this.centerY) {
                this.centerY = this.canvas.height / 2;
            }

            if (!this.outerRadius) {
                const numerator = this.canvas.width < this.canvas.height ? this.canvas.width : this.canvas.height;
                this.outerRadius = numerator / 2 - this.lineWidth;
            }

            this.updateResponsiveStateWithCanvas();
        }
    }

    private hasDrawContext(): boolean {
        return !(
            utils.isUndefined(this.canvas) ||
            utils.isUndefined(this.ctx) ||
            utils.isUndefined(this.centerX) ||
            utils.isUndefined(this.centerY) ||
            utils.isUndefined(this.outerRadius)
        );
    }

    clearCanvas(): void {
        if (this.hasDrawContext()) {
            this.ctx!.clearRect(0, 0, this.canvas!.width, this.canvas!.height);
        }
    }

    setCenter(centerX: number, centerY: number): void {
        this.centerX = centerX;
        this.centerY = centerY;
    }

    private drawImage(): void {
        if (this.wheelImage && this.hasDrawContext()) {
            const scaledCenterX = this.centerX! * this.scaleFactor;
            const scaledCenterY = this.centerY! * this.scaleFactor;

            const scaledWidth = this.wheelImage.width * this.scaleFactor;
            const scaledHeight = this.wheelImage.height * this.scaleFactor;

            const imageLeft = scaledCenterX - scaledWidth / 2;
            const imageTop = scaledCenterY - scaledHeight / 2;

            this.ctx!.save();
            this.ctx!.translate(scaledCenterX, scaledCenterY);
            this.ctx!.rotate(utils.degreesToRadians(this.rotationAngle));
            this.ctx!.translate(-scaledCenterX, -scaledCenterY);

            this.ctx!.drawImage(this.wheelImage, imageLeft, imageTop, scaledWidth, scaledHeight);

            this.ctx!.restore();
        }
    }

    private drawSegments(): void {
        if (this.hasDrawContext()) {
            this.segments.forEach((segment) => {
                segment.draw({
                    centerX: this.centerX!,
                    centerY: this.centerY!,
                    ctx: this.ctx!,
                    fillStyle: this.fillStyle,
                    innerRadius: this.innerRadius,
                    lineWidth: this.lineWidth,
                    outerRadius: this.outerRadius!,
                    rotationAngle: this.rotationAngle,
                    scaleFactor: this.scaleFactor,
                    strokeStyle: this.strokeStyle,
                });
            });
        }
    }

    private drawSegmentsImages(): void {
        if (this.hasDrawContext()) {
            this.segments.forEach((segment) =>
                segment.drawImage({
                    centerX: this.centerX!,
                    centerY: this.centerY!,
                    ctx: this.ctx!,
                    imageDirection: this.imageDirection,
                    rotationAngle: this.rotationAngle,
                    scaleFactor: this.scaleFactor,
                })
            );
        }
    }

    private drawSegmentsText(): void {
        if (this.hasDrawContext()) {
            this.segments.forEach((segment) => {
                return segment.drawText({
                    centerX: this.centerX!,
                    centerY: this.centerY!,
                    ctx: this.ctx!,
                    innerRadius: this.innerRadius,
                    outerRadius: this.outerRadius!,
                    rotationAngle: this.rotationAngle,
                    scaleFactor: this.scaleFactor,
                    textAlignment: this.textAlignment,
                    textDirection: this.textDirection,
                    textFillStyle: this.textFillStyle,
                    textFontFamily: this.textFontFamily,
                    textFontSize: this.textFontSize,
                    textFontWeight: this.textFontWeight,
                    textLineWidth: this.textLineWidth,
                    textMargin: this.textMargin,
                    textOrientation: this.textOrientation,
                    textStrokeStyle: this.textStrokeStyle,
                });
            });
        }
    }

    private drawPins(): void {
        if (this.pins && this.hasDrawContext()) {
            this.pins.draw({
                centerX: this.centerX!,
                centerY: this.centerY!,
                ctx: this.ctx!,
                outerRadius: this.outerRadius!,
                rotationAngle: this.rotationAngle,
                scaleFactor: this.scaleFactor,
            });
        }
    }

    private drawPointerGuide(): void {
        if (this.ctx && this.hasDrawContext()) {
            this.pointerGuide.draw({
                centerX: this.centerX!,
                centerY: this.centerY!,
                ctx: this.ctx,
                outerRadius: this.outerRadius!,
                pointerAngle: this.pointerAngle,
                scaleFactor: this.scaleFactor,
            });
        }
    }

    draw(clearTheCanvas?: boolean): void {
        if (this.hasDrawContext()) {
            const _clearTheCanvas = clearTheCanvas ?? this.clearTheCanvas;
            if (_clearTheCanvas) {
                this.clearCanvas();
            }

            if (this.drawMode === "image") {
                this.drawImage();
                this.drawSegmentsText();
                if (this.imageOverlay) {
                    this.drawSegments();
                }
            } else if (this.drawMode === "segmentImage") {
                this.drawSegmentsImages();
                this.drawSegmentsText();
                if (this.imageOverlay) {
                    this.drawSegments();
                }
            } else {
                this.drawSegments();
                this.drawSegmentsText();
            }

            this.drawPins();

            this.drawPointerGuide();
        }
    }

    private resize(): void {
        if (
            this.responsiveState &&
            this.responsiveState.enabled &&
            this.responsiveState.canvasHeight &&
            this.responsiveState.canvasWidth &&
            this.hasDrawContext()
        ) {
            const margin = this.responsiveState.margin;

            const windowInnerWidth = window.innerWidth - margin;
            const width =
                windowInnerWidth < this.responsiveState.minWidth
                    ? this.responsiveState.minWidth
                    : windowInnerWidth > this.responsiveState.canvasWidth
                    ? this.responsiveState.canvasWidth
                    : windowInnerWidth;
            const percentChange = width / this.responsiveState.canvasWidth;

            // NOTE: unlike an earlier version of this port, this is intentionally unconditional
            // (matching upstream Winwheel's winwheelResize, which has no such guard). Gating this
            // on `percentChange < 1.0` meant the canvas never grew back after shrinking: once the
            // window shrinks and then grows back to (or past) the original canvas width, `width` is
            // clamped to `canvasWidth` and `percentChange` is exactly `1.0`, so a `< 1.0` guard would
            // skip the resize and leave the canvas stuck at its smaller size with a stale scaleFactor.
            this.canvas!.width = this.responsiveState.canvasWidth * percentChange;

            if (this.responsiveState.scaleHeight) {
                const scaledHeight = this.responsiveState.canvasHeight * percentChange;
                const height =
                    scaledHeight < this.responsiveState.minHeight
                        ? this.responsiveState.minHeight
                        : scaledHeight > this.responsiveState.canvasHeight
                        ? this.responsiveState.canvasHeight
                        : scaledHeight;
                this.canvas!.height = height;
            }

            this.scaleFactor = percentChange;
            this.draw();
        }
    }

    private initializeResponsiveState(props: ResponsiveStateProps): void {
        if (!this.responsiveState) {
            this.responsiveState = {
                enabled: props.enabled ?? false,
                margin: props.margin ?? 40,
                minHeight: props.minHeight ?? 0,
                minWidth: props.minWidth ?? 0,
                scaleHeight: props.scaleHeight ?? false,
                setResponsiveCallbacks: false,
            };
        }
    }

    private updateResponsiveStateWithCanvas(): void {
        if (this.responsiveState && this.responsiveState.enabled && this.hasDrawContext()) {
            this.responsiveState.canvasHeight = this.canvas!.height;
            this.responsiveState.canvasWidth = this.canvas!.width;

            if (!this.responsiveState.setResponsiveCallbacks) {
                // Keep a reference to the bound listener (rather than wrapping it in a fresh
                // arrow function per call) so `destroy()` can actually remove it later --
                // `removeEventListener` only matches the exact function reference that was added.
                this.boundResize = this.resize.bind(this);
                window.addEventListener("load", this.boundResize);
                window.addEventListener("resize", this.boundResize);
                this.responsiveState.setResponsiveCallbacks = true;
            }
        }
    }

    /* Remove the window "load"/"resize" listeners registered for responsive mode.
     *
     * Must be called when a SpinningWheel instance is discarded (e.g. on component unmount),
     * otherwise every instance created over the app's lifetime leaks a pair of window listeners
     * that keep referencing it.
     */
    destroy(): void {
        if (this.boundResize) {
            window.removeEventListener("load", this.boundResize);
            window.removeEventListener("resize", this.boundResize);
            this.boundResize = undefined;
        }
        if (this.responsiveState) {
            this.responsiveState.setResponsiveCallbacks = false;
        }
    }

    private onCompleteAnimation(triggerCallback: boolean): void {
        if (triggerCallback) {
            if (this.animation.callbackFinished) {
                this.animation.callbackFinished(this.getChosenSegmentWithIdx());
            }
        }
    }

    private onUpdateAnimation(): void {
        if (this.animation?.hasTween()) {
            if (this.animation.clearTheCanvas) {
                this.clearCanvas();
            }

            if (this.animation.callbackBefore) {
                // NOTE: explicitly do not support calling eval() on text-based JavaScript code
                this.animation.callbackBefore();
            }

            this.draw(false);

            if (this.animation.callbackAfter) {
                // NOTE: explicitly do not support calling eval() on text-based JavaScript code
                this.animation.callbackAfter();
            }
            // NOTE: do not support sounds
        }
    }

    startAnimation(): void {
        if (this.animation) {
            this.animation.setPropsForType({ pointerAngle: this.pointerAngle });

            const tweenProps: gsap.TweenVars = {
                ease: this.animation.easing,
                onUpdate: this.onUpdateAnimation.bind(this),
                onComplete: this.onCompleteAnimation.bind(this),
                onCompleteParams: [true],
                repeat: this.animation.repeat,
                yoyo: this.animation.yoyo,
            };
            if (!(utils.isUndefined(this.animation.propertyName) || utils.isUndefined(this.animation.propertyValue))) {
                tweenProps[this.animation.propertyName!] = this.animation.propertyValue!;
            }

            this.animation.setTween(gsap.to(this, this.animation.duration, tweenProps));
        }
    }

    stopAnimation(triggerCallback: boolean): void {
        if (this.animation?.hasTween()) {
            this.animation.getTween()!.kill();

            this.onCompleteAnimation(triggerCallback);
        }
    }

    pauseAnimation(): void {
        if (this.animation?.hasTween()) {
            this.animation.getTween()!.pause();
        }
    }

    resumeAnimation(): void {
        if (this.animation?.hasTween()) {
            this.animation.getTween()!.play();
        }
    }
}
