import { defineStore } from "pinia";

export interface AppColorState {
    backgroundColor: string;
    color: string;
}

export interface FilterMenuColorState {
    backgroundColor: string;
}

export interface FilterColorState {
    filterMenu: FilterMenuColorState;
}

export interface NavbarColorState {
    backgroundColor: string;
}

export interface NavbarBrandColorState {
    color: string;
}

export interface NavbarItemColorState {
    color: string;
}

export interface NavColorState {
    navbar: NavbarColorState;
    navbarBrand: NavbarBrandColorState;
    navbarItem: NavbarItemColorState;
}

export interface SpinningWheelPointerGuideColorState {
    strokeStyle: string;
}

export interface SpinningWheelColorState {
    pointerGuide: SpinningWheelPointerGuideColorState;
    segmentColors: string[];
}

export interface ColorPaletteState {
    appContainer: AppColorState;
    filter: FilterColorState;
    nav: NavColorState;
    spinningWheel: SpinningWheelColorState;
}

export const useColorPaletteStore = defineStore("colorPalette", {
    state: (): ColorPaletteState => ({
        appContainer: {
            backgroundColor: "#FFFFFF",
            color: "#212529",
        },
        filter: {
            filterMenu: {
                backgroundColor: "#FFFFFF",
            },
        },
        nav: {
            navbar: {
                backgroundColor: "#343A40 !important",
            },
            navbarBrand: {
                color: "#FFFFFF",
            },
            navbarItem: {
                color: "rgba(255, 255, 255, .5)",
            },
        },
        spinningWheel: {
            pointerGuide: {
                strokeStyle: "black",
            },
            segmentColors: ["#c7522a", "#e5c185", "#fbf2c4", "#74a892", "#008585"],
        },
    }),

    actions: {},
});
