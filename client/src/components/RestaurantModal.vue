<script setup lang="ts">
import { useRestaurantGroupQueueStore } from "@/stores/restaurantGroupQueueStore";

interface RestaurantModalProps {
    restaurantGroupModalId: string;
}

const props = defineProps<RestaurantModalProps>();

const restaurantGroupQueueStore = useRestaurantGroupQueueStore();
</script>

<template>
    <div class="modal fade" :id="restaurantGroupModalId" tabindex="-1" role="dialog" aria-hidden="true">
        <div class="modal-dialog" role="document">
            <div class="modal-content">
                <div class="modal-header">
                    <h5>
                        Congratulations, you landed on {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }}!
                    </h5>
                    <button type="button" class="close" data-dismiss="modal" aria-label="Close">
                        <span aria-hidden="true">&times;</span>
                    </button>
                </div>
                <div class="modal-body">
                    <div v-if="restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasSingleLocation()">
                        <div
                            v-if="
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            Trust the wheel, make a
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.locations[0]
                                        ?.reservationLink || undefined
                                "
                                target="_blank"
                                >reservation</a
                            >. If you need more information before deciding, or are one of those people that needs to
                            review the menu, check out the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.locations[0]?.websiteLink ||
                                    undefined
                                "
                                target="_blank"
                                >website</a
                            >. Need directions? View the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.genMapsUrlForLocation(0) ||
                                    undefined
                                "
                                target="_blank"
                                >location</a
                            >.
                        </div>
                        <div
                            v-else-if="
                                !restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not accept
                            reservations, but trust the wheel. If you want to call before deciding, or are one of those
                            people that needs to review the menu, check out the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.locations[0]?.websiteLink ||
                                    undefined
                                "
                                target="_blank"
                                >website</a
                            >. Need directions? View the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.genMapsUrlForLocation(0) ||
                                    undefined
                                "
                                target="_blank"
                                >location</a
                            >.
                        </div>
                        <div
                            v-else-if="
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                !restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            Trust the wheel, make a
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.locations[0]
                                        ?.reservationLink || undefined
                                "
                                target="_blank"
                                >reservation</a
                            >. {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not have a website,
                            but we are pretty sure it exists. Need directions? View the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.genMapsUrlForLocation(0) ||
                                    undefined
                                "
                                target="_blank"
                                >location</a
                            >.
                        </div>
                        <div v-else>
                            {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not accept
                            reservations and has no website. Does it even exist? Only one way to find out - go check it
                            out and let us know. Need directions? View the
                            <a
                                :href="
                                    restaurantGroupQueueStore.getLatestRestaurantGroup()?.genMapsUrlForLocation(0) ||
                                    undefined
                                "
                                target="_blank"
                                >location</a
                            >.
                        </div>
                    </div>
                    <div v-else>
                        <div
                            v-if="
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            Trust the wheel, select the location closest to you to make a reservation. If you need more
                            information before deciding, or are one of those people that needs to review the menu, use
                            the website links. Need directions or help figuring out which location is closest? Use the
                            location links.
                        </div>
                        <div
                            v-else-if="
                                !restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not accept
                            reservations, but trust the wheel and head to the closest location. If you want to call
                            before deciding, or are one of those people that needs to review the menu, use the website
                            links. Need directions or help figuring out which location is closest? Use the location
                            links.
                        </div>
                        <div
                            v-else-if="
                                restaurantGroupQueueStore.getLatestRestaurantGroup()?.takesReservations() &&
                                !restaurantGroupQueueStore.getLatestRestaurantGroup()?.hasWebsite()
                            "
                        >
                            Trust the wheel, select the location closest to you to make a reservation.
                            {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not have a website,
                            but we are pretty sure it exists. Need directions or help figuring out which location is
                            closest? Use the location links.
                        </div>
                        <div v-else>
                            {{ restaurantGroupQueueStore.getLatestRestaurantGroup()?.name }} does not accept
                            reservations and has no website. Does it even exist? Only one way to find out - go check out
                            the closest location and let us know. Need directions or help figuring out which location is
                            closest? Use the location links.
                        </div>
                        <ul class="neighborhood-location-list-container">
                            <li
                                v-for="(location, idx) in restaurantGroupQueueStore.getLatestRestaurantGroup()
                                    ?.locations"
                            >
                                <a :href="location.reservationLink || undefined" target="_blank">
                                    {{ location.neighborhood }}
                                </a>
                                (<a v-if="location.websiteLink !== null" :href="location.websiteLink" target="_blank"
                                    >website,
                                </a>
                                <a
                                    :href="
                                        restaurantGroupQueueStore
                                            .getLatestRestaurantGroup()
                                            ?.genMapsUrlForLocation(idx) || undefined
                                    "
                                    target="_blank"
                                    >location</a
                                >)
                            </li>
                        </ul>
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
.neighborhood-location-list-container {
    margin-top: 16px;
}

.restaurant-modal-footer {
    padding: 5px;
    padding-right: 1rem;
}
</style>
