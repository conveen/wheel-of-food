import type { vi } from "vitest";

export interface SpinToStopTestContext {
    mathRandomMock: ReturnType<typeof vi.spyOn>;
    nativeMathRandom: () => number;
}
