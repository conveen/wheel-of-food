<script setup lang="ts">
import { onMounted, onUpdated } from "vue";

import type { SegmentWithIdx } from "@/components/spinning-wheel/animation";
import { Segment } from "@/components/spinning-wheel/segment";
import { SpinningWheel } from "@/components/spinning-wheel/spinningWheel";
import { useColorPaletteStore } from "@/stores/colorPaletteStore";
import { useFilterStore } from "@/stores/filterStore";
import { useRestaurantLruQueueStore } from "@/stores/restaurantLruQueueStore";
import type { Restaurant } from "@/stores/filterStore";

interface SpinningWheelProps {
    restaurantModalId: string;
}

const props = defineProps<SpinningWheelProps>();

const colorPaletteStore = useColorPaletteStore();
const filterStore = useFilterStore();
const restaurantLruQueueStore = useRestaurantLruQueueStore();

/* Update restaurant queue when wheel finishes spinning.
 */
function spinningWheelCallbackFinished(segmentWithIdx: SegmentWithIdx | null): void {
    if (segmentWithIdx === null) {
        console.debug("No segment provided to wheel spin finished callback");
        return;
    }

    const { idx } = segmentWithIdx;
    const restaurant = filterStore.filteredRestaurants?.at(idx);
    if (restaurant !== undefined) {
        console.debug(`Updating restaurant queue with ${restaurant.name}`);
        restaurantLruQueueStore.insert(restaurant);
        // TODO: Consider implementing via store instead of JQuery
        /* eslint-disable @typescript-eslint/ban-ts-comment,no-undef --
         * JQuery is already loaded by Bootstrap, using this to show modal
         * without re-implementing the show modal semantics that JQuery already handles.
         */
        //@ts-ignore
        $(`#${props.restaurantModalId}`).modal("show");
        /* eslint-enable @typescript-eslint/ban-ts-comment,no-undef */
    } else {
        console.debug("No restaurants in filtered list");
    }
}

const wheel = new SpinningWheel(
    {
        animation: {
            callbackFinished: spinningWheelCallbackFinished,
            duration: 3,
            type: "spinToStop",
        },
        innerRadius: 20,
        pins: {
            margin: 5,
            number: 90,
            visible: true,
        },
        pointerGuide: {
            strokeStyle: colorPaletteStore.spinningWheel.pointerGuide.strokeStyle,
            visible: true,
        },
        textAlignment: "center",
        textFontSize: 15,
        responsive: {
            enabled: true,
        },
    },
    false
);

/* Handle wheel click event.

Implements a simple state machine where:

- Start animation when wheel is clicked for the first time.
- Pause animation when wheel is already spinning (and is not finished).
- Resume animation when wheel is paused.
- Start animation when wheel is finished spinning.
*/
function onWheelClick(event: Event): void {
    // Ensures subsequent spins rotate wheel `wheel.animation.spins` times
    wheel.rotationAngle = wheel.rotationAngle % 360;
    const tween = wheel.animation?.getTween();
    if (tween && tween.isActive()) {
        if (tween.paused()) {
            wheel.resumeAnimation();
        } else {
            wheel.pauseAnimation();
        }
    } else {
        wheel.stopAnimation(false);
        wheel.startAnimation();
    }
}

onMounted(() => {
    wheel.setCanvasById("spinningWheel");
});

filterStore.$onAction(({ store, name, after }) => {
    after((_resolvedValue) => {
        if (name == "applyFilters") {
            wheel.setSegments(
                (store.filteredRestaurants || []).map((restaurant: Restaurant, idx: number) => {
                    const segmentColors = colorPaletteStore.spinningWheel.segmentColors;
                    const fillStyle = segmentColors[(idx + 1) % segmentColors.length];
                    return new Segment({ fillStyle: fillStyle, text: restaurant.name });
                })
            );
            wheel.draw();
        }
    });
});
</script>

<template>
    <canvas id="spinningWheel" width="500" height="500" @click.self="onWheelClick">
        Canvas not supported in your browser, please try using another browser.
    </canvas>
</template>

<style scoped></style>
