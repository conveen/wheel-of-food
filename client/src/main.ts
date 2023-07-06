import { createPinia } from "pinia";
import { createApp } from "vue";
import App from "./App.vue";

// import Bootstrap CSS assets
import "/node_modules/bootstrap/dist/css/bootstrap.min.css";

const stateStore = createPinia();
const app = createApp(App);
app.use(stateStore);
app.mount("#app");
