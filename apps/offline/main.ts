import './pwa'
import { mountApp } from '../../packages/shared-ui/mount'
import OfflinePage from './OfflinePage.vue'

mountApp([
  { path: '/', component: OfflinePage },
  { name: 'register', path: '/daftar', component: OfflinePage },
])
