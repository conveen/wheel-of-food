<script setup lang="ts">
import axios from "axios";
import { onMounted } from "vue";

import FilterMenu from "@/components/filterMenu/FilterMenu.vue";
import FilterMenuToggle from "@/components/filterMenu/FilterMenuToggle.vue";
import RestaurantModal from "@/components/RestaurantModal.vue";
import RestaurantQueue from "@/components/RestaurantQueue.vue";
import SpinningWheel from "@/components/spinningWheel/SpinningWheel.vue";
import { useFilterStore } from "@/stores/filterStore";
import { parseRestaurantData } from "@/stores/restaurantData";

function isLargeDevice(): boolean {
    if (window.matchMedia("(min-width: 992px)").matches) {
        return true;
    }

    return false;
}

const filterMenuId = "filterMenu";

const filterStore = useFilterStore();

onMounted(() => {
    console.debug("Loading restaurants");
    axios
        .get("/data/restaurants/latest/restaurants.json")
        .then((response) => {
            const { restaurants, skipped } = parseRestaurantData(response.data);
            filterStore.initializeRestaurants(restaurants);
            console.debug(`${restaurants.length} restaurants loaded (${skipped} skipped)`);
        })
        .catch((err) => {
            console.error("Failed to load restaurants: ", err);
        });
});
</script>

<template>
    <div class="row">
        <div class="col">
            <FilterMenuToggle :filter-menu-id="filterMenuId" :show-filter-menu="isLargeDevice()" />
        </div>
    </div>
    <div class="row">
        <FilterMenu :filter-menu-id="filterMenuId" :show-filter-menu="isLargeDevice()" />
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
