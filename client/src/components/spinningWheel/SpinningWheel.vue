<script setup lang="ts">
import "bootstrap";
import $ from "jquery";
import { onMounted, onUnmounted } from "vue";

import type { SegmentWithIdx } from "@/components/spinningWheel/animation";
import { Segment } from "@/components/spinningWheel/segment";
import { SpinningWheel } from "@/components/spinningWheel/spinningWheel";
import { resolveWinnerByUid } from "@/components/spinningWheel/winner";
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

// Restaurant groups the wheel's current segments were built from, keyed by uid.
// Rebuilt together with the segments so a winner can never be resolved against a
// different list than the one drawn on the wheel.
let restaurantGroupsByUid = new Map<string, RestaurantGroup>();

/* Update restaurant group queue when wheel finishes spinning.
 */
function spinningWheelCallbackFinished(segmentWithIdx: SegmentWithIdx | null): void {
    if (segmentWithIdx === null) {
        console.debug("No segment provided to wheel spin finished callback");
        return;
    }

    const restaurantGroup = resolveWinnerByUid(segmentWithIdx, restaurantGroupsByUid);
    if (restaurantGroup !== null) {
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
            scaleHeight: true,
        },
    },
    false
);

function setWheelSegmentsFromRestaurantGroupsAndDraw() {
    const restaurantGroups = (filterStore.filteredRestaurantGroups || []) as RestaurantGroup[];
    restaurantGroupsByUid = new Map(restaurantGroups.map((restaurantGroup) => [restaurantGroup.uid, restaurantGroup]));
    wheel.setSegments(
        restaurantGroups.map((restaurantGroup: RestaurantGroup, idx: number) => {
            const segmentColors = colorPaletteStore.spinningWheel.segmentColors;
            const fillStyle = segmentColors[idx % segmentColors.length];
            return new Segment({ fillStyle: fillStyle, text: restaurantGroup.name, uid: restaurantGroup.uid });
        })
    );
    wheel.draw();
}

onMounted(() => {
    wheel.setCanvasById(CANVAS_ID);
    setWheelSegmentsFromRestaurantGroupsAndDraw();
});

onUnmounted(() => {
    wheel.destroy();
});

filterStore.$onAction(({ store, name, after }) => {
    after((_resolvedValue) => {
        if (name === "applyFilters") {
            setWheelSegmentsFromRestaurantGroupsAndDraw();
        }
    });
});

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
</script>

<template>
    <canvas :id="CANVAS_ID" width="500" height="500" @click.self="onWheelClick">
        Canvas not supported in your browser, please try using another browser.
    </canvas>
</template>

<style scoped></style>
