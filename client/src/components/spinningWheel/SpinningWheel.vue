<script setup lang="ts">
import "bootstrap";
import $ from "jquery";
import { onUpdated } from "vue";

import type { SegmentWithIdx } from "@/components/spinningWheel/animation";
import { Segment } from "@/components/spinningWheel/segment";
import { SpinningWheel } from "@/components/spinningWheel/spinningWheel";
import { useColorPaletteStore } from "@/stores/colorPaletteStore";
import { useFilterStore } from "@/stores/filterStore";
import { useRestaurantGroupQueueStore } from "@/stores/restaurantGroupQueueStore";
import type { RestaurantGroup } from "@/stores/filterStore";

interface SpinningWheelProps {
    restaurantGroupModalId: string;
}

const props = defineProps<SpinningWheelProps>();
const CANVAS_ID = "spinningWheel";

const colorPaletteStore = useColorPaletteStore();
const filterStore = useFilterStore();
const restaurantGroupQueueStore = useRestaurantGroupQueueStore();

/* Update restaurant group queue when wheel finishes spinning.
 */
function spinningWheelCallbackFinished(segmentWithIdx: SegmentWithIdx | null): void {
    if (segmentWithIdx === null) {
        console.debug("No segment provided to wheel spin finished callback");
        return;
    }

    const { idx } = segmentWithIdx;
    const restaurantGroup = filterStore.filteredRestaurantGroups?.at(idx) as RestaurantGroup;
    if (restaurantGroup !== undefined) {
        console.debug(`Updating restaurant queue with ${restaurantGroup.name}`);
        restaurantGroupQueueStore.insert(restaurantGroup);
        $(`#${props.restaurantGroupModalId}`).modal("show");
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

onUpdated(() => {
    if (filterStore.locations.size > 0) {
        wheel.setCanvasById(CANVAS_ID);
        wheel.draw();
    }
});

filterStore.$onAction(({ store, name, after }) => {
    after((_resolvedValue) => {
        if (name == "applyFilters") {
            wheel.setSegments(
                ((store.filteredRestaurantGroups || []) as RestaurantGroup[]).map(
                    (restaurantGroup: RestaurantGroup, idx: number) => {
                        const segmentColors = colorPaletteStore.spinningWheel.segmentColors;
                        const fillStyle = segmentColors[(idx + 1) % segmentColors.length];
                        return new Segment({ fillStyle: fillStyle, text: restaurantGroup.name });
                    }
                )
            );
            wheel.draw();
        }
    });
});
</script>

<template>
    <div v-if="filterStore.locations.size === 0" class="text-center">Add a location filter to start spinning!</div>
    <div v-else-if="filterStore.filteredRestaurantGroups?.length === 0" class="text-center">
        No restaurants match your filters, try updating them to spin!
    </div>
    <div v-else-if="(filterStore.filteredRestaurantGroups?.length || 0) > 75" class="text-center">
        That's a lot of restaurants! Try updating the filters to narrow down the list.
    </div>
    <div v-else>
        <canvas :id="CANVAS_ID" width="500" height="500" @click.self="onWheelClick">
            Canvas not supported in your browser, please try using another browser.
        </canvas>
    </div>
</template>

<style scoped></style>
