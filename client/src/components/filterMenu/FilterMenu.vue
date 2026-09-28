<script setup lang="ts">
import { computed } from "vue";

import CuisineFilter from "@/components/filterMenu/CuisineFilter.vue";
import LocationFilter from "@/components/filterMenu/LocationFilter.vue";
import MealTypeFilter from "@/components/filterMenu/MealTypeFilter.vue";
import PriceFilter from "@/components/filterMenu/PriceFilter.vue";
import { useColorPaletteStore } from "@/stores/colorPaletteStore";

interface FilterMenuProps {
    filterMenuId: string;
    showFilterMenu: boolean;
}

const colorPaletteStore = useColorPaletteStore();
const props = defineProps<FilterMenuProps>();

// Computed (rather than a value derived once at setup) so the menu's shown/hidden
// class stays in sync as `showFilterMenu` changes after mount, e.g. when the
// viewport crosses the large-device breakpoint.
const menuClass = computed(() => {
    const baseClass = "filter-menu col-md-12 col-lg-3 collapse navbar-collapse";
    return props.showFilterMenu ? `${baseClass} show` : baseClass;
});
const filterClass = "col-xs-12 col-sm-6 col-lg-12 pl-0 pr-0";
</script>

<template>
    <div :id="filterMenuId" :class="menuClass" :style="colorPaletteStore.filter.filterMenu">
        <div class="form-group">
            <div :class="filterClass">
                <LocationFilter />
            </div>
        </div>
        <hr />
        <div class="form-group">
            <div :class="filterClass">
                <CuisineFilter />
            </div>
        </div>
        <hr />
        <div class="form-group">
            <div :class="filterClass">
                <MealTypeFilter />
            </div>
        </div>
        <hr />
        <div class="form-group">
            <div :class="filterClass">
                <PriceFilter />
            </div>
        </div>
    </div>
</template>

<style scoped>
.filter-menu {
    position: absolute;
    z-index: 1000;
}
</style>
