export interface PinProps {
    fillStyle?: string;
    lineWidth?: number;
    margin?: number;
    number?: number;
    outerRadius?: number;
    responsive?: boolean;
    strokeStyle?: string;
    visible?: boolean;
}

export class Pin implements PinProps {
    fillStyle?: string;
    lineWidth?: number;
    margin?: number;
    number?: number;
    outerRadius?: number;
    responsive?: boolean;
    strokeStyle?: string;
    visible?: boolean;

    constructor(props: PinProps) {
        this.fillStyle = props.fillStyle || "grey";
        this.lineWidth = props.lineWidth || 1;
        this.margin = props.margin || 3;
        this.number = props.number || 36;
        this.outerRadius = props.outerRadius || 3;
        this.responsive = props.responsive || false;
        this.strokeStyle = props.strokeStyle || "black";
        this.visible = props.visible || true;
    }
}
