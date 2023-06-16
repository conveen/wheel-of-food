import { defineStore } from "pinia";

import type { Restaurant } from "@/stores/filterStore";

export interface RestaurantTrackingMapItem {
    idx: number;
}

export interface RestaurantLruQueueState {
    maximumSize: number;
    queue: Restaurant[];
    trackingSet: Set<string>;
}

export function genUniqueHashforRestaurant(restaurant: Restaurant): string {
    return `${restaurant.country}${restaurant.state}${restaurant.city}${restaurant.neighborhood}${restaurant.name}`;
}

export const useRestaurantLruQueueStore = defineStore("restaurantLruQueue", {
    state: (): RestaurantLruQueueState => ({
        maximumSize: 5,
        queue: [],
        trackingSet: new Set(),
    }),

    getters: {
        latestRestaurant(): Restaurant | null {
            return this.peek();
        },

        latestRestaurantMapsUrl(): string | null {
            const latestRestaurant = this.peek();
            if (latestRestaurant === null) {
                return null;
            }

            const query = encodeURIComponent(`${latestRestaurant.name} in ${latestRestaurant.neighborhood} ${latestRestaurant.city} ${latestRestaurant.state}`);
            return `https://www.google.com/maps/search/?api=1&query=${query}`;
        },

        reversedQueue(): Restaurant[] {
            return this.queue.slice().reverse();
        },
    },

    actions: {
        clear(): void {
            this.queue.length = 0;
            this.trackingSet.clear();
        },

        insert(restaurant: Restaurant): void {
            const hash = genUniqueHashforRestaurant(restaurant);
            if (this.trackingSet.has(hash)) {
                // if item in queue already, move it to the front
                const idx = this.queue.findIndex((r) => genUniqueHashforRestaurant(r) === hash);
                this.queue.splice(idx, 1);
                this.queue.push(restaurant);
            } else {
                // if item not in queue, evict oldest entry if size is too big and add item to the front
                if (this.queue.length === this.maximumSize) {
                    this.queue.splice(0, 1);
                }
                this.queue.push(restaurant);
                this.trackingSet.add(hash);
            }
        },

        peek(): Restaurant | null {
            const latestRestaurant = this.queue.at(-1);
            if (latestRestaurant === undefined) {
                return null;
            }

            return latestRestaurant;
        },

        pop(): Restaurant | null {
            const restaurant = this.queue.pop();
            if (restaurant === undefined) {
                return undefined;
            }
            this.trackingSet.delete(genUniqueHashforRestaurant(restaurant));
            return restaurant;
        },

        size(): number {
            return this.queue.length;
        },
    },
});
