import 'bootstrap/dist/css/bootstrap.min.css'
import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppShell from './AppShell.vue'

export function mountApp(routes: RouteRecordRaw[]) {
  const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })
  createApp(AppShell).use(createPinia()).use(router).mount('#app')
}
