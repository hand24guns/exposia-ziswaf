import { mountApp } from '../../packages/shared-ui/mount'
import LandingApp from './LandingApp.vue'
import LandingPage from './LandingPage.vue'
import LoginPage from './LoginPage.vue'
import './landing.css'

mountApp(
  [
    { path: '/', component: LandingPage },
    { path: '/login', component: LoginPage },
  ],
  LandingApp,
)
