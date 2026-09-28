/* This module is a TypeScript port of Winwheel.js (https://github.com/zarocknz/javascript-winwheel),
 * Copyright (c) 2012-2019 Douglas McKechie, licensed under the MIT License.
 * See client/test/components/spinningWheel/Winwheel.mjs for the original source and full license text.
 */
import * as utils from "./utils";

export interface DrawPinsProps {
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    outerRadius: number;
    rotationAngle: number;
    scaleFactor: number;
}

export interface PinsProps {
    fillStyle?: string;
    lineWidth?: number;
    margin?: number;
    number?: number;
    outerRadius?: number;
    responsive?: boolean;
    strokeStyle?: string;
    visible?: boolean;
}

export class Pins implements PinsProps {
    fillStyle: string;
    lineWidth: number;
    margin: number;
    number: number;
    outerRadius: number;
    responsive: boolean;
    strokeStyle: string;
    visible: boolean;

    constructor(props: PinsProps) {
        this.fillStyle = props.fillStyle || "grey";
        this.lineWidth = props.lineWidth ?? 1;
        this.margin = props.margin ?? 3;
        this.number = props.number ?? 36;
        this.outerRadius = props.outerRadius ?? 3;
        this.responsive = props.responsive ?? false;
        this.strokeStyle = props.strokeStyle || "black";
        this.visible = props.visible ?? true;
    }

    draw(props: DrawPinsProps): void {
        if (this.visible && this.number > 0) {
            const scaledCenterX = props.centerX * props.scaleFactor;
            const scaledCenterY = props.centerY * props.scaleFactor;
            const scaledOuterRadius = props.outerRadius * props.scaleFactor;

            const pinMargin = this.responsive ? this.margin * props.scaleFactor : this.margin;
            const pinOuterRadius = this.responsive ? this.outerRadius * props.scaleFactor : this.outerRadius;
            const pinSpacing = 360 / this.number;

            for (let idx = 0; idx < this.number; idx++) {
                props.ctx.save();

                props.ctx.strokeStyle = this.strokeStyle;
                props.ctx.lineWidth = this.lineWidth;
                props.ctx.fillStyle = this.fillStyle;

                props.ctx.translate(scaledCenterX, scaledCenterY);
                props.ctx.rotate(utils.degreesToRadians((idx + 1) * pinSpacing + props.rotationAngle));
                props.ctx.translate(-scaledCenterX, -scaledCenterY);

                props.ctx.beginPath();
                props.ctx.arc(
                    scaledCenterX,
                    scaledCenterY - scaledOuterRadius + pinOuterRadius + pinMargin,
                    pinOuterRadius,
                    0,
                    2 * Math.PI
                );
                props.ctx.fill();
                props.ctx.stroke();

                props.ctx.restore();
            }
        }
    }
}
