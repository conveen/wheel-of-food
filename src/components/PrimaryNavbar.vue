<script setup lang="ts">
import GitHubIcon from "@/components/icons/GitHubIcon.vue";
import { useColorPaletteStore } from "@/stores/colorPaletteStore";

const colorPaletteStore = useColorPaletteStore();
</script>

<template>
    <nav class="primary-navbar navbar d-print" :style="colorPaletteStore.nav.navbar">
        <a class="navbar-brand" :style="colorPaletteStore.nav.navbarBrand" href="#">Wheel of Food</a>

        <ul class="navbar-nav ml-md-auto">
            <li class="nav-item">
                <a
                    class="nav-link pl-2 pr-1 mx-1 py-3 my-n2"
                    :style="colorPaletteStore.nav.navbarItem"
                    href="https://github.com/conveen/wheel-of-food"
                    target="_blank"
                    rel="noopener"
                    aria-label="GitHub"
                >
                    <GitHubIcon class="navbar-nav-svg" titleName="GitHub" />
                </a>
            </li>
        </ul>
    </nav>
</template>

<style scoped>
.primary-navbar .navbar-nav-svg {
    display: inline-block;
    width: 1.2rem;
    height: 1.2rem;
    vertical-align: text-top;
}
</style>
