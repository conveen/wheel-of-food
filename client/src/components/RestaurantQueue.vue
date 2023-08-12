<script setup lang="ts">
import $ from "jquery";

import HandWithIndexFingerIcon from "@/components/icons/HandWithIndexFingerIcon.vue";
import InformationIcon from "@/components/icons/InformationIcon.vue";
import { useRestaurantGroupQueueStore } from "@/stores/restaurantGroupQueueStore";

interface RestaurantQueueProps {
    restaurantGroupModalId: string;
}

const props = defineProps<RestaurantQueueProps>();

const restaurantGroupQueueStore = useRestaurantGroupQueueStore();

function onRestaurantGroupClick(queueIdx: number): void {
    const restaurantGroup = restaurantGroupQueueStore.getQueue()[queueIdx];
    console.debug(`Updating restaurant queue with ${restaurantGroup.name}`);
    restaurantGroupQueueStore.insert(restaurantGroup);
    $(`#${props.restaurantGroupModalId}`).modal("show");
}
</script>

<template>
    <div v-if="restaurantGroupQueueStore.size() > 0">
        <div class="form-group" style="margin-bottom: 0rem">
            <span class="restaurant-group-queue-icon">
                <HandWithIndexFingerIcon />
            </span>
            <label for="restaurantGroupQueueCard">Restaurants Picked</label>
        </div>
        <div id="restaurantGroupQueueCard" class="card">
            <div class="list-group list-group-flush">
                <a
                    v-for="(restaurantGroup, queueIdx) in restaurantGroupQueueStore.getQueue()"
                    :key="restaurantGroup.uid"
                    class="list-group-item list-group-item-action"
                    href="#"
                    @click.stop="onRestaurantGroupClick(queueIdx)"
                >
                    {{ restaurantGroup.name }}
                    <span v-if="!restaurantGroup.takesReservations()" class="restaurant-group-queue-icon">
                        <a
                            v-if="restaurantGroup.hasWebsite()"
                            data-toggle="tooltip"
                            data-placement="bottom"
                            title="This restaurant does not accept reservations."
                        >
                            <InformationIcon />
                        </a>
                        <a
                            v-else
                            data-toggle="tooltip"
                            data-placement="bottom"
                            title="This restaurant does not accept reservations and has no website."
                        >
                            <InformationIcon />
                        </a>
                    </span>
                </a>
            </div>
        </div>
    </div>
</template>

<style scoped>
.restaurant-group-queue-icon {
    display: inline-block;
    margin-right: 3px;
    width: 1.5rem;
}
</style>
