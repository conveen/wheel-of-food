import type { vi } from "vitest";

export interface SpinToStopTestContext {
    mathRandomMock: typeof vi.spyOn;
    nativeMathRandom: () => number;
}
