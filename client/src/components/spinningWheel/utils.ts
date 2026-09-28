/* This module is a TypeScript port of Winwheel.js (https://github.com/zarocknz/javascript-winwheel),
 * Copyright (c) 2012-2019 Douglas McKechie, licensed under the MIT License.
 * See client/test/components/spinningWheel/Winwheel.mjs for the original source and full license text.
 */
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
