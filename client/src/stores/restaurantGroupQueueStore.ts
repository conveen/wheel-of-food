import { defineStore } from "pinia";

import type { RestaurantGroup } from "@/stores/filterStore";

export interface RestaurantTrackingMapItem {
    idx: number;
}

export interface RestaurantGroupQueueState {
    maximumSize: number;
    queue: RestaurantGroup[];
    trackingSet: Set<string>;
}

export const useRestaurantGroupQueueStore = defineStore("restaurantGroupQueue", {
    state: (): RestaurantGroupQueueState => ({
        maximumSize: 5,
        queue: [],
        trackingSet: new Set(),
    }),

    getters: {
        peek(): RestaurantGroup | null {
            return (this.queue.at(-1) as RestaurantGroup) || null;
        },

        getLatestRestaurantGroup(): RestaurantGroup | null {
            return this.peek;
        },

        getQueue(): RestaurantGroup[] {
            return this.queue.slice().reverse() as RestaurantGroup[];
        },

        size(): number {
            return this.queue.length;
        },
    },

    actions: {
        clear(): void {
            this.queue.length = 0;
            this.trackingSet.clear();
        },

        insert(restaurantGroup: RestaurantGroup): void {
            // if item in queue already, move it to the front
            // otherwise, evict oldest entry if size is too big and add item to the front
            if (this.trackingSet.has(restaurantGroup.uid)) {
                const idx = this.queue.findIndex((rg) => rg.uid === restaurantGroup.uid);
                if (idx !== -1) {
                    this.queue.splice(idx, 1);
                }
                this.queue.push(restaurantGroup);
            } else {
                if (this.queue.length >= this.maximumSize) {
                    const [evicted] = this.queue.splice(0, 1);
                    if (evicted !== undefined) {
                        this.trackingSet.delete(evicted.uid);
                    }
                }
                this.queue.push(restaurantGroup);
                this.trackingSet.add(restaurantGroup.uid);
            }
        },

        pop(): RestaurantGroup | null {
            const restaurantGroup = this.queue.pop() as RestaurantGroup | undefined;
            if (restaurantGroup === undefined) {
                return null;
            }
            this.trackingSet.delete(restaurantGroup.uid);
            return restaurantGroup;
        },
    },
});
