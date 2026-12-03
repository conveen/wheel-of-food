/* This module is a TypeScript port of Winwheel.js (https://github.com/zarocknz/javascript-winwheel),
 * Copyright (c) 2012-2019 Douglas McKechie, licensed under the MIT License.
 * See client/test/components/spinningWheel/Winwheel.mjs for the original source and full license text.
 */
import * as utils from "./utils";
import type { VoidFunc } from "./utils";

export type CssFontWeight = "normal" | "bold" | "bolder" | "lighter" | "number" | "initial" | "inherit";

export type TextAlignment = "center" | "inner" | "outer";

export type TextDirection = "normal" | "reversed";

export type TextOrientation = "curved" | "horizontal" | "vertical";

export interface DrawSegmentProps {
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    fillStyle?: string;
    innerRadius: number;
    lineWidth: number;
    outerRadius: number;
    rotationAngle: number;
    scaleFactor: number;
    strokeStyle: string;
}

export interface DrawSegmentImageProps {
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    imageDirection: ImageDirection;
    rotationAngle: number;
    scaleFactor: number;
}

export interface DrawSegmentTextProps {
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    innerRadius: number;
    outerRadius: number;
    rotationAngle: number;
    scaleFactor: number;
    textAlignment: TextAlignment;
    textDirection: TextDirection;
    textFillStyle: string;
    textFontFamily: string;
    textFontSize: number;
    textFontWeight: CssFontWeight;
    textLineWidth: number;
    textMargin: number;
    textOrientation: TextOrientation;
    textStrokeStyle?: string;
}

export interface DrawSegmentTextLineProps {
    alignment: TextAlignment;
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    direction: TextDirection;
    fillStyle: string;
    fontSize: number;
    innerRadius: number;
    lineOffset: number;
    margin: number;
    numTextLines: number;
    orientation: TextOrientation;
    outerRadius: number;
    rotationAngle: number;
    strokeStyle?: string;
    textLine: string;
}

interface DrawSegmentTextLineVerticalProps extends DrawSegmentTextLineProps {
    dY: number;
}

interface DrawSegmentTextLineCurvedProps extends DrawSegmentTextLineProps {
    radius: number;
}

interface CurvedDrawAngleData {
    anglePerChar: number;
    drawAngle: number;
}

export type ImageDirection = "N" | "S" | "E" | "W";

export interface ImageCoordinatesForDirection {
    imageAngle: number;
    imageLeft: number;
    imageTop: number;
}

/*
 * Props for {@link Segment} constructor.
 */
export interface SegmentProps {
    fillStyle?: string;
    image?: string;
    imageDirection?: ImageDirection;
    imgData?: HTMLImageElement;
    lineWidth?: number;
    size?: number;
    strokeStyle?: string;
    text?: string;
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
    /* Caller-defined stable identity; the wheel itself never reads it. */
    uid?: string;
}

export class Segment implements SegmentProps {
    endAngle: number;
    fillStyle?: string;
    image?: string;
    imageDirection?: ImageDirection;
    imgData?: HTMLImageElement;
    lineWidth?: number;
    size?: number;
    startAngle: number;
    strokeStyle?: string;
    text?: string;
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
    uid?: string;

    constructor(props: SegmentProps) {
        this.endAngle = 0;
        this.fillStyle = props.fillStyle;
        this.image = props.image;
        this.imageDirection = props.imageDirection;
        this.imgData = props.imgData;
        this.lineWidth = props.lineWidth;
        this.size = props.size;
        this.startAngle = 0;
        this.strokeStyle = props.strokeStyle;
        this.text = props.text || "";
        this.textAlignment = props.textAlignment;
        this.textDirection = props.textDirection;
        this.textFillStyle = props.textFillStyle;
        this.textFontFamily = props.textFontFamily;
        this.textFontSize = props.textFontSize;
        this.textFontWeight = props.textFontWeight;
        this.textLineWidth = props.textLineWidth;
        this.textMargin = props.textMargin;
        this.textOrientation = props.textOrientation;
        this.textStrokeStyle = props.textStrokeStyle;
        this.uid = props.uid;
    }

    changeImage(image: string, imageDirection: ImageDirection, onLoad: VoidFunc): void {
        this.image = image;
        this.imageDirection = imageDirection;

        this.imgData = new Image();
        this.imgData.onload = onLoad;
        this.imgData.src = this.image;
    }

    draw(props: DrawSegmentProps): void {
        const fillStyle = this.fillStyle || props.fillStyle;
        if (fillStyle) {
            props.ctx.fillStyle = fillStyle;
        }
        props.ctx.lineWidth = this.lineWidth ?? props.lineWidth;
        props.ctx.strokeStyle = this.strokeStyle || props.strokeStyle;

        const scaledCenterX = props.centerX * props.scaleFactor;
        const scaledCenterY = props.centerY * props.scaleFactor;
        const scaledInnerRadius = props.innerRadius * props.scaleFactor;
        const scaledOuterRadius = props.outerRadius * props.scaleFactor;

        const startRotationAngleRadians = utils.degreesToRadians(this.startAngle + props.rotationAngle - 90);
        const endRotationAngleRadians = utils.degreesToRadians(this.endAngle + props.rotationAngle - 90);
        props.ctx.beginPath();
        if (scaledInnerRadius === 0) {
            props.ctx.moveTo(scaledCenterX, scaledCenterY);
        } else {
            const rhs = scaledInnerRadius - props.ctx.lineWidth / 2;
            const dX = Math.cos(startRotationAngleRadians) * rhs;
            const dY = Math.sin(startRotationAngleRadians) * rhs;
            props.ctx.moveTo(scaledCenterX + dX, scaledCenterY + dY);
        }

        props.ctx.arc(
            scaledCenterX,
            scaledCenterY,
            scaledOuterRadius,
            startRotationAngleRadians,
            endRotationAngleRadians,
            false
        );

        if (scaledInnerRadius === 0) {
            props.ctx.lineTo(scaledCenterX, scaledCenterY);
        } else {
            props.ctx.arc(
                scaledCenterX,
                scaledCenterY,
                scaledInnerRadius,
                endRotationAngleRadians,
                startRotationAngleRadians,
                true
            );
        }

        if (props.ctx.fillStyle) {
            props.ctx.fill();
        }
        props.ctx.stroke();
    }

    private genImageCoordinatesForNorth(
        centerX: number,
        centerY: number,
        scaledWidth: number,
        scaledHeight: number
    ): ImageCoordinatesForDirection {
        return {
            imageAngle: this.startAngle + (this.endAngle - this.startAngle) / 2,
            imageLeft: centerX - scaledWidth / 2,
            imageTop: centerY - scaledHeight,
        };
    }

    private genImageCoordinatesForSouth(
        centerX: number,
        centerY: number,
        scaledWidth: number
    ): ImageCoordinatesForDirection {
        return {
            imageAngle: this.startAngle + 180 + (this.endAngle - this.startAngle) / 2,
            imageLeft: centerX - scaledWidth / 2,
            imageTop: centerY,
        };
    }

    private genImageCoordinatesForEast(
        centerX: number,
        centerY: number,
        scaledHeight: number
    ): ImageCoordinatesForDirection {
        return {
            imageAngle: this.startAngle + 270 + (this.endAngle - this.startAngle) / 2,
            imageLeft: centerX,
            imageTop: centerY - scaledHeight / 2,
        };
    }

    private genImageCoordinatesForWest(
        centerX: number,
        centerY: number,
        scaledWidth: number,
        scaledHeight: number
    ): ImageCoordinatesForDirection {
        return {
            imageAngle: this.startAngle + 90 + (this.endAngle - this.startAngle) / 2,
            imageLeft: centerX - scaledWidth,
            imageTop: centerY - scaledHeight / 2,
        };
    }

    drawImage(props: DrawSegmentImageProps): void {
        if (this.imgData && this.imgData.height) {
            const scaledCenterX = props.centerX * props.scaleFactor;
            const scaledCenterY = props.centerY * props.scaleFactor;
            const scaledWidth = this.imgData.width * props.scaleFactor;
            const scaledHeight = this.imgData.height * props.scaleFactor;
            const imageDirection = this.imageDirection || props.imageDirection;

            const { imageAngle, imageLeft, imageTop } =
                imageDirection === "N"
                    ? this.genImageCoordinatesForNorth(scaledCenterX, scaledCenterY, scaledWidth, scaledHeight)
                    : imageDirection === "S"
                    ? this.genImageCoordinatesForSouth(scaledCenterX, scaledCenterY, scaledWidth)
                    : imageDirection === "E"
                    ? this.genImageCoordinatesForEast(scaledCenterX, scaledCenterY, scaledHeight)
                    : this.genImageCoordinatesForWest(scaledCenterX, scaledCenterY, scaledWidth, scaledHeight);

            props.ctx.save();
            props.ctx.translate(scaledCenterX, scaledCenterY);

            props.ctx.rotate(utils.degreesToRadians(props.rotationAngle + imageAngle));
            props.ctx.translate(-scaledCenterX, -scaledCenterY);

            props.ctx.drawImage(this.imgData, imageLeft, imageTop, scaledWidth, scaledHeight);

            props.ctx.restore();
        }
    }

    private genTextAngleNormalHorizontal(props: DrawSegmentTextLineProps): number {
        return utils.degreesToRadians(this.endAngle - (this.endAngle - this.startAngle) / 2 + props.rotationAngle - 90);
    }

    private genTextAngleReversedHorizontal(props: DrawSegmentTextLineProps): number {
        return utils.degreesToRadians(
            this.endAngle - (this.endAngle - this.startAngle) / 2 + props.rotationAngle - 90 - 180
        );
    }

    private genXPositionNormalHorizontal(props: DrawSegmentTextLineProps): number {
        if (props.alignment === "inner") {
            props.ctx.textAlign = "right";
            return props.centerX + props.innerRadius + props.margin;
        } else if (props.alignment === "outer") {
            props.ctx.textAlign = "left";
            return props.centerX + props.outerRadius - props.margin;
        } else {
            props.ctx.textAlign = "center";
            return props.centerX + props.innerRadius + (props.outerRadius - props.innerRadius) / 2 + props.margin;
        }
    }

    private genXPositionReversedHorizontal(props: DrawSegmentTextLineProps): number {
        if (props.alignment === "inner") {
            props.ctx.textAlign = "right";
            return props.centerX - props.innerRadius - props.margin;
        } else if (props.alignment === "outer") {
            props.ctx.textAlign = "left";
            return props.centerX - props.outerRadius + props.margin;
        } else {
            props.ctx.textAlign = "center";
            return props.centerX - props.innerRadius - (props.outerRadius - props.innerRadius) / 2 - props.margin;
        }
    }

    private genYPositionHorizontal(props: DrawSegmentTextLineProps): number {
        return props.centerY + props.lineOffset;
    }

    private drawTextLineHorizontal(
        props: DrawSegmentTextLineProps,
        genTextAngle: (props: DrawSegmentTextLineProps) => number,
        genXPosition: (props: DrawSegmentTextLineProps) => number,
        genYPosition: (props: DrawSegmentTextLineProps) => number
    ): void {
        const textAngle = genTextAngle(props);

        props.ctx.save();
        props.ctx.translate(props.centerX, props.centerY);
        props.ctx.rotate(textAngle);
        props.ctx.translate(-props.centerX, -props.centerY);

        props.ctx.textBaseline = "middle";
        const x = genXPosition(props);
        const y = genYPosition(props);

        props.ctx.fillText(props.textLine, x, y);

        if (props.strokeStyle) {
            props.ctx.strokeText(props.textLine, x, y);
        }

        props.ctx.restore();
    }

    private genTextAngleNormalVertical(props: DrawSegmentTextLineProps): number {
        return utils.degreesToRadians(this.endAngle - (this.endAngle - this.startAngle) / 2 + props.rotationAngle);
    }

    private genTextAngleReversedVertical(props: DrawSegmentTextLineProps): number {
        return utils.degreesToRadians(
            this.endAngle - (this.endAngle - this.startAngle) / 2 - 180 + props.rotationAngle
        );
    }

    private genXPositionVertical(props: DrawSegmentTextLineProps): number {
        return props.centerX + props.lineOffset;
    }

    private genYPositionNormalVertical(props: DrawSegmentTextLineVerticalProps): number {
        if (props.alignment === "inner") {
            props.ctx.textBaseline = "bottom";
            return props.centerY - props.innerRadius - props.margin;
        } else if (props.alignment === "outer") {
            props.ctx.textBaseline = "top";
            return props.centerY - props.outerRadius + props.margin;
        } else {
            props.ctx.textBaseline = "middle";
            const centerAdjustment = props.textLine.length > 1 ? (props.dY * (props.textLine.length - 1)) / 2 : 0;
            return (
                props.centerY -
                props.innerRadius -
                (props.outerRadius - props.innerRadius) / 2 -
                centerAdjustment -
                props.margin
            );
        }
    }

    private genYPositionReversedVertical(props: DrawSegmentTextLineVerticalProps): number {
        if (props.alignment === "inner") {
            props.ctx.textBaseline = "top";
            return props.centerY + props.innerRadius + props.margin;
        } else if (props.alignment === "outer") {
            props.ctx.textBaseline = "bottom";
            return props.centerY + props.outerRadius - props.margin;
        } else {
            props.ctx.textBaseline = "middle";
            const centerAdjustment = props.textLine.length > 1 ? (props.dY * (props.textLine.length - 1)) / 2 : 0;
            return (
                props.centerY +
                props.innerRadius +
                (props.outerRadius - props.innerRadius) / 2 +
                centerAdjustment +
                props.margin
            );
        }
    }

    private updateYPositionForCharNormalVertical(y: number, dY: number, alignment: TextAlignment): number {
        return alignment === "inner" ? y - dY : y + dY;
    }

    private updateYPositionForCharReversedVertical(y: number, dY: number, alignment: TextAlignment): number {
        return alignment === "inner" ? y + dY : y - dY;
    }

    private drawTextLineVertical(
        props: DrawSegmentTextLineProps,
        genTextAngle: (props: DrawSegmentTextLineProps) => number,
        genXPosition: (props: DrawSegmentTextLineProps) => number,
        genYPosition: (props: DrawSegmentTextLineVerticalProps) => number,
        updateYPositionForChar: (y: number, dY: number, alignment: TextAlignment) => number
    ): void {
        const textAngle = genTextAngle(props);
        const x = genXPosition(props);
        const dY = props.fontSize - props.fontSize / 9;

        props.ctx.save();
        props.ctx.translate(props.centerX, props.centerY);
        props.ctx.rotate(textAngle);
        props.ctx.translate(-props.centerX, -props.centerY);

        props.ctx.textAlign = "center";
        let y = genYPosition({ ...props, dY: dY });
        for (const char of props.textLine) {
            props.ctx.fillText(char, x, y);

            if (props.strokeStyle) {
                props.ctx.strokeText(char, x, y);
            }

            y = updateYPositionForChar(y, dY, props.alignment);
        }

        props.ctx.restore();
    }

    private genRadiusCurved(props: DrawSegmentTextLineProps): number {
        const fontSizeAdjustment = props.fontSize * (props.numTextLines - 1);

        if (props.alignment === "inner") {
            props.ctx.textBaseline = "bottom";
            const radius = props.innerRadius + props.margin;
            return props.direction === "normal" ? radius + fontSizeAdjustment : radius;
        } else if (props.alignment === "outer") {
            props.ctx.textBaseline = "top";
            const radius = props.outerRadius - props.margin;
            return props.direction === "reversed" ? radius - fontSizeAdjustment : radius;
        } else {
            props.ctx.textBaseline = "middle";
            return props.innerRadius + props.margin + (props.outerRadius - props.innerRadius) / 2;
        }
    }

    private genDrawAngleForCharCurved(props: DrawSegmentTextLineCurvedProps): CurvedDrawAngleData {
        let anglePerChar = 0;
        let drawAngle = 0;

        if (props.textLine.length > 1) {
            props.ctx.textAlign = "left";

            anglePerChar = 4 * (props.fontSize / 10) * (100 / props.radius);
            const totalArc = anglePerChar * props.textLine.length;
            drawAngle = this.startAngle + ((this.endAngle - this.startAngle) / 2 - totalArc / 2);
        } else {
            props.ctx.textAlign = "center";

            drawAngle = this.startAngle + (this.endAngle - this.startAngle) / 2;
        }

        drawAngle += props.rotationAngle;
        if (props.direction === "reversed") {
            drawAngle -= 180;
        }

        return { anglePerChar: anglePerChar, drawAngle: drawAngle };
    }

    private drawTextLineCurved(
        props: DrawSegmentTextLineProps,
        genRadius: (props: DrawSegmentTextLineProps) => number,
        genDrawAngleForChar: (props: DrawSegmentTextLineCurvedProps) => CurvedDrawAngleData
    ): void {
        const radius = genRadius(props);

        const drawAngleData = genDrawAngleForChar({ ...props, radius: radius });
        const { anglePerChar } = drawAngleData;
        let { drawAngle } = drawAngleData;

        const x = props.centerX;
        const y = props.centerY - radius + props.lineOffset;
        for (const char of props.textLine) {
            props.ctx.save();
            props.ctx.translate(props.centerX, props.centerY);
            props.ctx.rotate(utils.degreesToRadians(drawAngle));
            props.ctx.translate(-props.centerX, -props.centerY);

            props.ctx.fillText(char, x, y);

            if (props.strokeStyle) {
                props.ctx.strokeText(char, x, y);
            }

            drawAngle += anglePerChar;
            props.ctx.restore();
        }
    }

    private drawTextLine(props: DrawSegmentTextLineProps): void {
        if (props.direction === "reversed") {
            if (props.orientation === "horizontal") {
                this.drawTextLineHorizontal(
                    props,
                    this.genTextAngleReversedHorizontal.bind(this),
                    this.genXPositionReversedHorizontal.bind(this),
                    this.genYPositionHorizontal.bind(this)
                );
            } else if (props.orientation === "vertical") {
                this.drawTextLineVertical(
                    props,
                    this.genTextAngleReversedVertical.bind(this),
                    this.genXPositionVertical.bind(this),
                    this.genYPositionReversedVertical.bind(this),
                    this.updateYPositionForCharReversedVertical.bind(this)
                );
            } else {
                this.drawTextLineCurved(
                    props,
                    this.genRadiusCurved.bind(this),
                    this.genDrawAngleForCharCurved.bind(this)
                );
            }
        } else {
            if (props.orientation === "horizontal") {
                this.drawTextLineHorizontal(
                    props,
                    this.genTextAngleNormalHorizontal.bind(this),
                    this.genXPositionNormalHorizontal.bind(this),
                    this.genYPositionHorizontal.bind(this)
                );
            } else if (props.orientation === "vertical") {
                this.drawTextLineVertical(
                    props,
                    this.genTextAngleNormalVertical.bind(this),
                    this.genXPositionVertical.bind(this),
                    this.genYPositionNormalVertical.bind(this),
                    this.updateYPositionForCharNormalVertical.bind(this)
                );
            } else {
                this.drawTextLineCurved(
                    props,
                    this.genRadiusCurved.bind(this),
                    this.genDrawAngleForCharCurved.bind(this)
                );
            }
        }
    }

    drawText(props: DrawSegmentTextProps): void {
        if (this.text) {
            props.ctx.save();

            const scaledCenterX = props.centerX * props.scaleFactor;
            const scaledCenterY = props.centerY * props.scaleFactor;
            const scaledInnerRadius = props.innerRadius * props.scaleFactor;
            const scaledOuterRadius = props.outerRadius * props.scaleFactor;

            const alignment = this.textAlignment || props.textAlignment;
            const direction = this.textDirection || props.textDirection;
            const fillStyle = this.textFillStyle || props.textFillStyle;
            const fontFamily = this.textFontFamily || props.textFontFamily;
            const fontSize = (this.textFontSize ?? props.textFontSize) * props.scaleFactor;
            const fontWeight = this.textFontWeight || props.textFontWeight;
            const fontSetting = `${fontWeight} ${fontSize}px ${fontFamily}`;
            const lineWidth = this.textLineWidth || props.textLineWidth;
            const margin = (this.textMargin ?? props.textMargin) * props.scaleFactor;
            const orientation = this.textOrientation || props.textOrientation;
            const strokeStyle = this.textStrokeStyle || props.textStrokeStyle;

            props.ctx.font = fontSetting;
            props.ctx.fillStyle = fillStyle;
            props.ctx.lineWidth = lineWidth;
            if (strokeStyle) {
                props.ctx.strokeStyle = strokeStyle;
            }

            const textLines = this.text.split("\n");
            const numTextLines = textLines.length;
            const lineOffset =
                orientation === "curved" && (alignment === "inner" || alignment === "outer")
                    ? 0
                    : 0 - fontSize * (numTextLines / 2) + fontSize / 2;

            textLines.forEach((textLine) => {
                this.drawTextLine({
                    alignment: alignment,
                    centerX: scaledCenterX,
                    centerY: scaledCenterY,
                    ctx: props.ctx,
                    direction: direction,
                    fillStyle: fillStyle,
                    fontSize: fontSize,
                    innerRadius: scaledInnerRadius,
                    lineOffset: lineOffset,
                    margin: margin,
                    numTextLines: numTextLines,
                    orientation: orientation,
                    outerRadius: scaledOuterRadius,
                    rotationAngle: props.rotationAngle,
                    strokeStyle: strokeStyle,
                    textLine: textLine,
                });
            });
        }
    }
}
