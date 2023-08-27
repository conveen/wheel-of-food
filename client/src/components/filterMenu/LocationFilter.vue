<script setup lang="ts">
import { storeToRefs } from "pinia";
import { reactive } from "vue";

import LocationFilterIcon from "@/components/icons/LocationFilterIcon.vue";
import SearchWithTypeahead from "@/components/typeahead/SearchWithTypeahead.vue";
import { useFilterStore } from "@/stores/filterStore";

interface LocationFilterProps {
    iconId?: string;
    inputId?: string;
    label?: string;
    placeholder?: string;
    typeaheadMenuId?: string;
}

const props = withDefaults(defineProps<LocationFilterProps>(), {
    iconId: "locationFilterIcon",
    inputId: "locationFilterInput",
    label: "Location",
    placeholder: "Location",
    typeaheadMenuId: "locationFilterDatalist",
});

const filterStore = useFilterStore();

function onLocationsFilterTermClick(event: Event): void {
    const locationFilterTermElement = event.target as HTMLAnchorElement;
    // Cannot use .innerText or .innerHTML because they can be manipulated by user
    // and .innerText removes excess whitespace which can cause bugs when deleting a location with extra whitespace
    const locationFilterTerm = locationFilterTermElement.dataset.filterTerm;

    // Only update filter store if the data-filter-term attribute is present on the element
    // Users/scripts can remove the filter by manipulating the DOM
    if (locationFilterTerm !== undefined) {
        filterStore.deleteLocation(locationFilterTerm);
        console.debug(`Deleted ${locationFilterTerm} from Locations filter`);
    }
}

function onInputElementEnter(event: Event): void {
    const inputElement = event.target as HTMLInputElement;
    const newLocation = inputElement.value;

    if (newLocation !== "") {
        filterStore.addLocation(newLocation);
        console.debug(`Added ${newLocation} to Locations filter`);
    }

    // Clear input element after adding location to locations filter
    inputElement.value = "";
}

const controllerProps = {
    datasets: {
        cities: () => filterStore.locationFilterDatasets.cities,
        neighborhoods: () => filterStore.locationFilterDatasets.neighborhoods,
    },
    identifiers: {
        input: { idName: props.inputId },
        menu: { idName: props.typeaheadMenuId },
    },
    minLength: 1,
    onInputElementEnter: onInputElementEnter,
    placeholder: props.placeholder,
};
const engineProps = {
    caseInsensitive: true,
};
</script>

<template>
    <span :id="iconId" class="filter-icon"><LocationFilterIcon /></span>
    <label :for="inputId">{{ label }}</label>
    <SearchWithTypeahead :controllerProps="controllerProps" :engineProps="engineProps" />
    <a
        v-for="location in filterStore.locations"
        :key="location"
        class="location-filter-term badge badge-light"
        href="#"
        :data-filter-term="location"
        @click.self="onLocationsFilterTermClick"
    >
        {{ location }}
    </a>
</template>

<style scoped>
.location-filter-term {
    margin-top: 10px;
}
</style>
