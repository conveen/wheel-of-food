import { defineStore } from "pinia";

import type { TypeaheadDataset } from "../components/typeahead/engine";

/* Price represented by dollar signs.
 *
 * `$` is least expensive, `$$$$` is most expensive.
 * Should align with dollars signs on reservation page for restaurant
 * unless the price indicator is clearly wrong.
 */
export enum DollarSigns {
    One = "$",
    Two = "$$",
    Three = "$$$",
    Four = "$$$$",
}

/* Type of meal.
 *
 * Dessert and drinks are included as meal types because I cannot think of a better word.
 */
export enum MealType {
    Breakfast = "breakfast",
    Lunch = "lunch",
    Dinner = "dinner",
    Dessert = "dessert",
    Drinks = "drinks",
}

/* Extended location data for a restaurant in a specific neighborhood.
 *
 * Neighborhood is the most granular supported location specification for a restaurant.
 * Restaurants often provide website and reservation links for specific locations, so both attributes are tied to this structure.
 * In some cases, multiple restaurants of the same group (chain) are located in one neighborhood (e.g. Starbucks),
 * in which case we pick website and reservation links for one of the neighborhood locations.
 */
export interface NeighborhoodLocation {
    neighborhood: string;
    reservationLink: string | null;
    websiteLink: string | null;
}

/* Restaurant location in a specific neighborhood.
 *
 * @see NeighborhoodLocation for why neighborhood and `websiteLink`/`reservationLink` are a separate interface.
 */
export interface Restaurant extends NeighborhoodLocation {
    city: string;
    country: string;
    cuisine: string;
    labels: string[];
    mealTypes: MealType[];
    name: string;
    price: DollarSigns;
    state: string;
}

/* Group of one or more {@link Restaurant}s in a city.
 *
 * Restaurants are grouped at the city level so one restaurant with many locations
 * only shows up once on the wheel. We do this because:
 * 1. One restaurant with many locations should not have a higher probability of getting chosen than restaurants with fewer locations.
 * 2. There may be two restaurants with the same name in different cities that are not affiliated.
 *
 * @see NeighborhoodLocation for more information about `locations`.
 */
export class RestaurantGroup implements Omit<Restaurant, "neighborhood" | "reservationLink" | "websiteLink"> {
    public city!: string;
    public country!: string;
    public cuisine!: string;
    public labels!: string[];
    public locations!: NeighborhoodLocation[];
    public mealTypes!: MealType[];
    public name!: string;
    public price!: DollarSigns;
    public state!: string;
    public uid!: string;
    private _takesReservations: boolean;
    private _hasWebsite: boolean;

    /* Generate {@link RestaurantGroup} ID for a restaurant.
     */
    public static genIdFromRestaurant(restaurant: Restaurant): string {
        return RestaurantGroup.genUniqueIdAtCityGranularity(
            restaurant.country,
            restaurant.state,
            restaurant.city,
            restaurant.name
        );
    }

    /* Generate unique ID for a {@link Restaurant} or {@link RestaurantGroup} at the city granularity.
     *
     * Guaranteed to be unique for a restaurant (group) at the city granularity, and stable for the
     * same {@link Restaurant} across neighborhoods.
     *
     * @see https://github.com/conveen/wheel-of-food/issues/105 - a naive `-`-joined string previously
     * allowed collisions (e.g. `("US","NY","New York","Foo-Bar")` and `("US","NY","New York-Foo","Bar")`
     * both produced `"US-NY-New York-Foo-Bar"`). JSON-encoding the components avoids that ambiguity.
     */
    private static genUniqueIdAtCityGranularity(country: string, state: string, city: string, name: string): string {
        return JSON.stringify([country, state, city, name]);
    }

    private static getNeighborhoodLocationFromRestaurant(restaurant: Restaurant): NeighborhoodLocation {
        return {
            neighborhood: restaurant.neighborhood,
            reservationLink: restaurant.reservationLink,
            websiteLink: restaurant.websiteLink,
        };
    }

    constructor(restaurant: Restaurant) {
        this.setRestaurantGroupDataFromRestaurant(restaurant);
        this.locations = [];
        this._takesReservations = false;
        this._hasWebsite = false;
        this.addRestaurant(restaurant);
    }

    public genMapsUrlForLocation(locationIdx: number): string {
        const neighborhoodLocation = this.locations.at(locationIdx);
        if (neighborhoodLocation === undefined) {
            throw new Error(
                `Expected location index between ${-this.locations.length} and ${
                    this.locations.length
                }, got ${locationIdx}`
            );
        }

        const query = encodeURIComponent(
            `${this.name} in ${neighborhoodLocation.neighborhood} ${this.city} ${this.state}`
        );
        return `https://www.google.com/maps/search/?api=1&query=${query}`;
    }

    public hasSingleLocation(): boolean {
        return this.locations.length === 1;
    }

    public hasWebsite(): boolean {
        return this._hasWebsite;
    }

    public takesReservations(): boolean {
        return this._takesReservations;
    }

    public addRestaurant(restaurant: Restaurant): void {
        if (
            restaurant.name !== this.name ||
            restaurant.country !== this.country ||
            restaurant.state !== this.state ||
            restaurant.city !== this.city
        ) {
            throw new Error("Restaurant name and/or location does not match this restaurant group");
        }

        if (restaurant.reservationLink !== null) {
            this._takesReservations = true;
        }
        if (restaurant.websiteLink !== null) {
            this._hasWebsite = true;
        }

        this.locations.push(RestaurantGroup.getNeighborhoodLocationFromRestaurant(restaurant));
    }

    private setRestaurantGroupDataFromRestaurant(restaurant: Restaurant): void {
        this.city = restaurant.city;
        this.country = restaurant.country;
        this.cuisine = restaurant.cuisine;
        this.labels = restaurant.labels;
        this.mealTypes = restaurant.mealTypes;
        this.name = restaurant.name;
        this.price = restaurant.price;
        this.state = restaurant.state;
        this.uid = RestaurantGroup.genUniqueIdAtCityGranularity(
            restaurant.country,
            restaurant.state,
            restaurant.city,
            restaurant.name
        );
    }
}

class LocationFilterDatasets {
    public cities: TypeaheadDataset;
    private citiesCache: Set<string>;
    public countries: TypeaheadDataset;
    private countriesCache: Set<string>;
    public neighborhoods: TypeaheadDataset;
    private neighborhoodsCache: Set<string>;
    public states: TypeaheadDataset;
    private statesCache: Set<string>;

    public static genLocationTermFromRestaurant(
        restaurant: Restaurant,
        granularity: "city" | "neighborhood" | "state" | "country"
    ): string {
        if (granularity === "city") {
            return `${restaurant.city} (${restaurant.state}, ${restaurant.country})`;
        } else if (granularity === "neighborhood") {
            return `${restaurant.neighborhood} (${restaurant.city}, ${restaurant.state}, ${restaurant.country})`;
        } else if (granularity === "state") {
            return `${restaurant.state} (${restaurant.country})`;
        } else {
            return restaurant.country;
        }
    }

    private static genEmptyDatasetWithDisplayName(displayName: string): TypeaheadDataset {
        return {
            data: [],
            displayName: displayName,
        };
    }

    constructor() {
        this.cities = LocationFilterDatasets.genEmptyDatasetWithDisplayName("City");
        this.citiesCache = new Set();

        this.countries = LocationFilterDatasets.genEmptyDatasetWithDisplayName("Country");
        this.countriesCache = new Set();

        this.neighborhoods = LocationFilterDatasets.genEmptyDatasetWithDisplayName("Neighborhood");
        this.neighborhoodsCache = new Set();

        this.states = LocationFilterDatasets.genEmptyDatasetWithDisplayName("State");
        this.statesCache = new Set();
    }

    public addCity(restaurant: Restaurant): void {
        const term = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "city");
        if (!this.citiesCache.has(term)) {
            this.citiesCache.add(term);
            this.cities.data.push({
                term: term,
                displayName: term,
            });
        }
    }

    public addCountry(restaurant: Restaurant): void {
        const term = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "country");
        if (!this.countriesCache.has(term)) {
            this.countriesCache.add(term);
            this.countries.data.push({
                term: term,
                displayName: term,
            });
        }
    }

    public addNeighborhood(restaurant: Restaurant): void {
        const term = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "neighborhood");
        if (!this.neighborhoodsCache.has(term)) {
            this.neighborhoodsCache.add(term);
            this.neighborhoods.data.push({
                term: term,
                displayName: term,
            });
        }
    }

    public addState(restaurant: Restaurant): void {
        const term = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "state");
        if (!this.statesCache.has(term)) {
            this.statesCache.add(term);
            this.states.data.push({
                term: term,
                displayName: term,
            });
        }
    }

    public addRestaurant(restaurant: Restaurant): void {
        this.addCity(restaurant);
        this.addCountry(restaurant);
        this.addNeighborhood(restaurant);
        this.addState(restaurant);
    }
}

export interface CuisineFilterOptions {
    [cuisine: string]: number;
}

export interface FilterState {
    cuisine: string | null;
    cuisineFilterOptions: CuisineFilterOptions;
    filteredRestaurantGroups: RestaurantGroup[] | null;
    locations: Set<string>;
    locationFilterDatasets: LocationFilterDatasets;
    mealTypes: Set<MealType>;
    prices: Set<DollarSigns>;
    restaurants: Restaurant[] | null;
}

function genAdder(x: number): (y: number) => number {
    return (y) => {
        return x + y;
    };
}

function setOrUpdateProperty<V>(
    object: Record<string, V>,
    property: string,
    newValue: V,
    updateFn: (currentValue: V) => V
): void {
    // biome-ignore lint/suspicious/noPrototypeBuiltins: Object.hasOwn() needs an ES2022 lib target, not yet enabled here
    if (!Object.prototype.hasOwnProperty.call(object, property)) {
        object[property] = newValue;
    } else {
        object[property] = updateFn(object[property]);
    }
}

export const useFilterStore = defineStore("filter", {
    state: (): FilterState => ({
        cuisine: null,
        cuisineFilterOptions: {},
        filteredRestaurantGroups: null,
        locations: new Set(),
        locationFilterDatasets: new LocationFilterDatasets(),
        mealTypes: new Set(),
        prices: new Set(),
        restaurants: null,
    }),

    actions: {
        /* Whether restaurant matches the cuisine filter.
         *
         * Either cuisine filter is null (not set) or restaurant cuisine is an exact match.
         */
        matchesCuisineFilter(restaurant: Restaurant): boolean {
            return this.cuisine === null || restaurant.cuisine === this.cuisine;
        },

        /* Whether restaurant matches the locations filter.
         *
         * Either location filter is null (not set), or the city or neighborhood matches at least one location.
         * A match is not just on city or neighborhood name alone,
         * because cities with the same name across state would conflict.
         *
         * @see {@link LocationFilterDatasets.genLocationTermFromRestaurant} for how the location terms are generated.
         */
        matchesCityNeighborhoodLocationsFilter(restaurant: Restaurant): boolean {
            const cityTerm = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "city");
            const neighborhoodTerm = LocationFilterDatasets.genLocationTermFromRestaurant(restaurant, "neighborhood");

            return this.locations.size === 0 || this.locations.has(cityTerm) || this.locations.has(neighborhoodTerm);
        },

        /* Whether restaurant matches the meal types filter.
         *
         * Either meal type filter is null (not set) or at least one restaurant meal type overlaps with the filter.
         */
        matchesMealTypesFilter(restaurant: Restaurant): boolean {
            return this.mealTypes.size === 0 || restaurant.mealTypes.some((mealType) => this.mealTypes.has(mealType));
        },

        /* Whether restaurant matches the prices filter.
         *
         * Either prices filter is null (not set) or the price is a subset of the prices filter.
         */
        matchesPricesFilter(restaurant: Restaurant): boolean {
            return this.prices.size === 0 || this.prices.has(restaurant.price);
        },

        /* Whether restaurant matches the current filters.
         *
         * @see {@link matchesCuisineFilter}
         * @see {@link matchesLocationFilter}
         * @see {@link matchesMealTypesFilter}
         * @see {@link matchesPricesFilter}
         */
        matchesCurrentFilters(restaurant: Restaurant): boolean {
            return (
                this.matchesCuisineFilter(restaurant) &&
                this.matchesCityNeighborhoodLocationsFilter(restaurant) &&
                this.matchesMealTypesFilter(restaurant) &&
                this.matchesPricesFilter(restaurant)
            );
        },

        /* Whether restaurant matches every filter except cuisine.
         *
         * Used to compute the cuisine dropdown's own option list: it must not depend on the
         * cuisine filter itself, or selecting a cuisine collapses the dropdown down to just that
         * one option with no way to switch back except clearing it entirely.
         */
        matchesFiltersExceptCuisine(restaurant: Restaurant): boolean {
            return (
                this.matchesCityNeighborhoodLocationsFilter(restaurant) &&
                this.matchesMealTypesFilter(restaurant) &&
                this.matchesPricesFilter(restaurant)
            );
        },

        /* Whether restaurant matches every filter except location.
         *
         * @see {@link matchesFiltersExceptCuisine} - same rationale, applied to the location
         * typeahead's dataset instead of the cuisine dropdown's options.
         */
        matchesFiltersExceptLocation(restaurant: Restaurant): boolean {
            return (
                this.matchesCuisineFilter(restaurant) &&
                this.matchesMealTypesFilter(restaurant) &&
                this.matchesPricesFilter(restaurant)
            );
        },

        /* Apply filters to create the filtered restaurant group list.
         *
         * @see {@link RestaurantGroup}
         * @see {@link matchesCurrentFilters}
         */
        applyFilters(): void {
            if (this.restaurants) {
                console.debug("Applying filters to restaurant list");
                this.clearCuisineFilterOptions();
                // Rebuilt from scratch every call (rather than only ever appended to) so stale
                // terms from a since-changed filter don't linger in the location typeahead.
                this.locationFilterDatasets = new LocationFilterDatasets();
                const addOne = genAdder(1);

                this.filteredRestaurantGroups = Object.values(
                    this.restaurants.reduce<Record<string, RestaurantGroup>>((restaurantGroupMap, restaurant) => {
                        if (this.matchesFiltersExceptCuisine(restaurant)) {
                            setOrUpdateProperty<number>(this.cuisineFilterOptions, restaurant.cuisine, 1, addOne);
                        }
                        if (this.matchesFiltersExceptLocation(restaurant)) {
                            this.locationFilterDatasets.addRestaurant(restaurant);
                        }

                        if (this.matchesCurrentFilters(restaurant)) {
                            // Add restaurant to restaurant group mapping
                            const restaurantGroupId = RestaurantGroup.genIdFromRestaurant(restaurant);
                            // biome-ignore lint/suspicious/noPrototypeBuiltins: Object.hasOwn() needs an ES2022 lib target, not yet enabled here
                            if (Object.prototype.hasOwnProperty.call(restaurantGroupMap, restaurantGroupId)) {
                                restaurantGroupMap[restaurantGroupId].addRestaurant(restaurant);
                            } else {
                                restaurantGroupMap[restaurantGroupId] = new RestaurantGroup(restaurant);
                            }
                        }

                        return restaurantGroupMap;
                    }, {})
                );
                console.debug(`${this.filteredRestaurantGroups.length} restaurant groups meet the filter criteria`);
            }
        },

        /***** Clear State *****/
        clearCuisine(): void {
            if (this.cuisine !== null) {
                this.cuisine = null;
                this.applyFilters();
            }
        },

        clearCuisineFilterOptions(): void {
            this.cuisineFilterOptions = {};
        },

        clearLocation(): void {
            if (this.locations.size > 0) {
                this.locations.clear();
                this.applyFilters();
            }
        },

        clearMealType(): void {
            if (this.mealTypes.size !== 0) {
                this.mealTypes.clear();
                this.applyFilters();
            }
        },

        clearPrice(): void {
            if (this.prices.size > 0) {
                this.prices.clear();
                this.applyFilters();
            }
        },

        /***** Setters *****/
        setCuisine(cuisine: string): void {
            if (cuisine !== this.cuisine) {
                this.cuisine = cuisine;
                this.applyFilters();
            }
        },

        addLocation(location: string): void {
            if (this.locations === null) {
                this.locations = new Set();
            }

            if (!this.locations.has(location)) {
                this.locations.add(location);
                this.applyFilters();
            }
        },

        addMealType(mealType: MealType): void {
            if (!this.mealTypes.has(mealType)) {
                this.mealTypes.add(mealType);
                this.applyFilters();
            }
        },

        deleteLocation(location: string): void {
            if (this.locations.has(location)) {
                this.locations.delete(location);
                this.applyFilters();
            }
        },

        deleteMealType(mealType: MealType): void {
            if (this.mealTypes.has(mealType)) {
                this.mealTypes.delete(mealType);
                this.applyFilters();
            }
        },

        addPrice(price: DollarSigns): void {
            if (!this.prices.has(price)) {
                this.prices.add(price);
                this.applyFilters();
            }
        },

        deletePrice(price: DollarSigns): void {
            if (this.prices.has(price)) {
                this.prices.delete(price);
                this.applyFilters();
            }
        },

        initializeRestaurants(restaurants: Restaurant[]): void {
            this.restaurants = restaurants;
            this.applyFilters();
        },
    },
});
