import icon from 'bootstrap-icons/icons/globe2.svg'
import { mountApp } from '../../packages/shared-ui/mount'
import BuildPreview from '../../packages/shared-ui/BuildPreview.vue'

mountApp([
  {
    path: '/',
    component: BuildPreview,
    props: { title: 'Halaman Publik', icon },
  },
])
