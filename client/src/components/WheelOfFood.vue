<script setup lang="ts">
import axios from "axios";
import { onMounted, onUnmounted, ref } from "vue";

import FilterMenu from "@/components/filterMenu/FilterMenu.vue";
import FilterMenuToggle from "@/components/filterMenu/FilterMenuToggle.vue";
import RestaurantModal from "@/components/RestaurantModal.vue";
import RestaurantQueue from "@/components/RestaurantQueue.vue";
import SpinningWheel from "@/components/spinningWheel/SpinningWheel.vue";
import { useFilterStore } from "@/stores/filterStore";

const filterMenuId = "filterMenu";

const filterStore = useFilterStore();

// Tracks whether the viewport currently matches the "large device" breakpoint.
// Uses a MediaQueryList change listener (rather than checking window size once
// at setup) so the filter menu's default open/closed state stays correct across
// resizes/orientation changes, not just at initial mount.
const largeDeviceMediaQuery = window.matchMedia("(min-width: 992px)");
const isLargeDevice = ref(largeDeviceMediaQuery.matches);

function onLargeDeviceMediaQueryChange(event: MediaQueryListEvent): void {
    isLargeDevice.value = event.matches;
}

onMounted(() => {
    console.debug("Loading restaurants");
    axios
        .get("/data/restaurants/latest/restaurants.json")
        .then((response) => {
            filterStore.initializeRestaurants(response.data);
            console.debug(`${filterStore.restaurants?.length || 0} restaurants loaded`);
        })
        .catch((err) => {
            console.error("Failed to load restaurants: ", err);
        });

    largeDeviceMediaQuery.addEventListener("change", onLargeDeviceMediaQueryChange);
});

onUnmounted(() => {
    largeDeviceMediaQuery.removeEventListener("change", onLargeDeviceMediaQueryChange);
});
</script>

<template>
    <div class="row">
        <div class="col">
            <FilterMenuToggle :filter-menu-id="filterMenuId" :show-filter-menu="isLargeDevice" />
        </div>
    </div>
    <div class="row">
        <FilterMenu :filter-menu-id="filterMenuId" :show-filter-menu="isLargeDevice" />
        <div class="col-md-0 col-lg-3"></div>
        <div class="col-md-12 col-lg-6 mb-4">
            <div class="row justify-content-center">
                <div v-if="filterStore.locations.size === 0" class="text-center">
                    Add a location filter to start spinning!
                </div>
                <div v-else-if="filterStore.filteredRestaurantGroups?.length === 0" class="text-center">
                    No restaurants match your filters, try updating them to spin!
                </div>
                <div v-else-if="(filterStore.filteredRestaurantGroups?.length ?? 0) > 75" class="text-center">
                    That's a lot of restaurants! Try updating the filters to narrow down the list.
                </div>
                <div v-else>
                    <SpinningWheel restaurant-group-modal-id="restaurantGroupModal" />
                </div>
            </div>
        </div>
        <div class="col-md-12 col-lg-3">
            <RestaurantQueue restaurant-group-modal-id="restaurantGroupModal" />
        </div>
    </div>
    <RestaurantModal restaurant-group-modal-id="restaurantGroupModal" />
</template>

<style>
.filter-icon {
    display: inline-block;
    margin-right: 3px;
    width: 1.5rem;
}
</style>
