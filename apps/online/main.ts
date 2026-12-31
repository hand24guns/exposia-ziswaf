import icon from 'bootstrap-icons/icons/cloud.svg'
import { mountApp } from '../../packages/shared-ui/mount'
import BuildPreview from '../../packages/shared-ui/BuildPreview.vue'
import RegisterPreview from './RegisterPreview.vue'

mountApp([
  { path: '/register', component: RegisterPreview },
  {
    path: '/',
    component: BuildPreview,
    props: { title: 'Edisi Online', icon },
  },
])
