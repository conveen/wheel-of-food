<script setup lang="ts">
import { useRestaurantLruQueueStore } from "@/stores/restaurantLruQueueStore";

interface RestaurantModalProps {
    restaurantModalId: string;
}

const props = defineProps<RestaurantModalProps>();

const restaurantLruQueueStore = useRestaurantLruQueueStore();
</script>

<template>
    <div class="modal fade" :id="restaurantModalId" tabindex="-1" role="dialog" aria-hidden="true">
        <div class="modal-dialog" role="document">
            <div class="modal-content">
                <div class="modal-header">
                    <h5>Congratulations, you landed on {{ restaurantLruQueueStore.latestRestaurant?.name }}!</h5>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="row">
                        <div v-if="restaurantLruQueueStore.latestRestaurant?.reservationLink !== null && restaurantLruQueueStore.latestRestaurant?.websiteLink !== null">
                            Trust the wheel, make a <a :href="restaurantLruQueueStore.latestRestaurant?.reservationLink" target="_blank">reservation</a>.
                            If you need more information before deciding, or are one of those people that needs to review the menu,
                            check out the <a :href="restaurantLruQueueStore.latestRestaurant?.websiteLink" target="_blank">website</a>.
                            Need directions? See the location on <a :href="restaurantLruQueueStore.latestRestaurantMapsUrl" target="_blank">Google Maps</a>.
                        </div>
                        <div v-else-if="restaurantLruQueueStore.latestRestaurant?.reservationLink !== null && restaurantLruQueueStore.latestRestaurant?.websiteLink === null">
                            Trust the wheel, make a <a :href="restaurantLruQueueStore.latestRestaurant?.reservationLink" target="_blank">reservation</a>.
                            {{ restaurantLruQueueStore.latestRestaurant?.name }} does not have a website, but we are pretty sure it exists.
                            Need directions? See the location on <a :href="restaurantLruQueueStore.latestRestaurantMapsUrl" target="_blank">Google Maps</a>.
                        </div>
                        <div v-else-if="restaurantLruQueueStore.latestRestaurant?.reservationLink === null && restaurantLruQueueStore.latestRestaurant?.websiteLink !== null">
                            {{ restaurantLruQueueStore.latestRestaurant?.name }} does not accept reservations, but trust the wheel.
                            If you want to call before deciding, or are one of those people that needs to review the menu,
                            check out the <a :href="restaurantLruQueueStore.latestRestaurant?.websiteLink" target="_blank">website</a>.
                            Need directions? See the location on <a :href="restaurantLruQueueStore.latestRestaurantMapsUrl" target="_blank">Google Maps</a>.
                        </div>
                        <div v-else>
                            {{ restaurantLruQueueStore.latestRestaurant?.name }} does not accept reservations and has no wesbite.
                            Does it even exist? Only one way to find out - go check it out and let us know.
                            Need directions? See the location on <a :href="restaurantLruQueueStore.latestRestaurantMapsUrl" target="_blank">Google Maps</a>.
                        </div>
                    </div>
                </div>
                <div class="modal-footer restaurant-modal-footer">
                    <button type="button" class="btn btn-secondary" data-dismiss="modal">Spin Again</button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped>
.restaurant-modal-footer {
    padding: 5px;
    padding-right: 1rem;
}
</style>
