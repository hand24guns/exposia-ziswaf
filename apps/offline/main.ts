import icon from 'bootstrap-icons/icons/laptop.svg'
import { mountApp } from '../../packages/shared-ui/mount'
import BuildPreview from '../../packages/shared-ui/BuildPreview.vue'

mountApp([
  {
    path: '/',
    component: BuildPreview,
    props: { title: 'Edisi Offline', icon },
  },
])
