<script setup lang="ts">
import HandWithIndexFingerIcon from "@/components/icons/HandWithIndexFingerIcon.vue";
import InformationIcon from "@/components/icons/InformationIcon.vue";
import { genUniqueHashforRestaurant, useRestaurantLruQueueStore } from "@/stores/restaurantLruQueueStore";

const restaurantLruQueueStore = useRestaurantLruQueueStore();
</script>

<template>
    <div v-if="restaurantLruQueueStore.size() > 0">
        <div class="form-group" style="margin-bottom: 0rem">
            <span class="restaurant-queue-icon">
                <HandWithIndexFingerIcon />
            </span>
            <label for="restaurantQueueCard">Restaurants Picked</label>
        </div>
        <div id="restaurantQueueCard" class="card">
            <ul class="list-group list-group-flush">
                <li
                    class="list-group-item"
                    v-for="restaurant in restaurantLruQueueStore.getQueue()"
                    :key="genUniqueHashforRestaurant(restaurant)"
                >
                    <a v-if="restaurant.reservationLink !== null" :href="restaurant.reservationLink" target="_blank">
                        {{ restaurant.name }}
                    </a>
                    <a v-else :href="restaurant.websiteLink || undefined" target="_blank">
                        {{ restaurant.name }}
                        <span class="restaurant-queue-icon">
                            <a
                                v-if="restaurant.websiteLink !== null"
                                data-toggle="tooltip"
                                data-placement="bottom"
                                title="This restaurant does not accept reservations, click the link to view the website."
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
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped>
.restaurant-queue-icon {
    display: inline-block;
    margin-right: 3px;
    width: 1.5rem;
}
</style>
