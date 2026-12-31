import 'bootstrap/dist/css/bootstrap.min.css'
import { createPinia } from 'pinia'
import { createApp, type Component } from 'vue'
import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import AppShell from './AppShell.vue'

export function mountApp(routes: RouteRecordRaw[], shell: Component = AppShell) {
  const router = createRouter({ history: createWebHistory(import.meta.env.BASE_URL), routes })
  createApp(shell).use(createPinia()).use(router).mount('#app')
}
