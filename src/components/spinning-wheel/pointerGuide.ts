import * as utils from "./utils";

export interface DrawPointerGuideProps {
    centerX: number;
    centerY: number;
    ctx: CanvasRenderingContext2D;
    outerRadius: number;
    pointerAngle: number;
    scaleFactor: number;
}

export interface PointerGuideProps {
    lineWidth?: number;
    strokeStyle?: string;
    visible?: boolean;
}

export class PointerGuide {
    lineWidth: number;
    strokeStyle: string;
    visible: boolean;

    constructor(props: PointerGuideProps) {
        this.lineWidth = props.lineWidth ?? 3;
        this.strokeStyle = props.strokeStyle || "red";
        this.visible = props.visible ?? false;
    }

    draw(props: DrawPointerGuideProps): void {
        if (this.visible) {
            const scaledCenterX = props.centerX * props.scaleFactor;
            const scaledCenterY = props.centerY * props.scaleFactor;
            const scaledOuterRadius = props.outerRadius * props.scaleFactor;

            props.ctx.save();

            props.ctx.translate(scaledCenterX, scaledCenterY);
            props.ctx.rotate(utils.degreesToRadians(props.pointerAngle));
            props.ctx.translate(-scaledCenterX, -scaledCenterY);

            props.ctx.strokeStyle = this.strokeStyle;
            props.ctx.lineWidth = this.lineWidth;

            props.ctx.beginPath();
            props.ctx.moveTo(scaledCenterX, scaledCenterY);
            props.ctx.lineTo(scaledCenterX, -(scaledOuterRadius / 4));
            props.ctx.stroke();

            props.ctx.restore();
        }
    }
}
