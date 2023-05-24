export type VoidFunc = () => void;

export function degreesToRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
}

export function isUndefined<T>(object: T): boolean {
    return typeof object === "undefined";
}

export function propertyIsUndefined<T, K extends keyof T>(object: T, propertyName: K): boolean {
    return isUndefined(object[propertyName]);
}

export function setPropertyIfUndefined<T, K extends keyof T, V extends T[K]>(
    object: T,
    propertyName: K,
    propertyValue: V
): void {
    if (propertyIsUndefined<T, K>(object, propertyName)) {
        object[propertyName] = propertyValue;
    }
}
