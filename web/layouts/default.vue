<script setup lang="ts">
import DashboardHeader from '~/components/sidebars/DashboardHeader.vue'
import DashboardSidebar from '~/components/sidebars/DashboardSidebar.vue'
import { ElMessage } from 'element-plus'
import { errorMessage } from '~/utils/crud'

const route = useRoute()
const { user, logout } = useAuth()
const collapsed = ref(false)
const mobileOpen = ref(false)
const loggingOut = ref(false)
const { t } = useI18n()
const profileDialogOpen = ref(false)
const passwordDialogOpen = ref(false)
const changingPassword = ref(false)
const passwordError = ref('')
const passwords = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })

const clearPasswordForm = () => {
  passwords.oldPassword = ''
  passwords.newPassword = ''
  passwords.confirmPassword = ''
  passwordError.value = ''
}
const changePassword = async () => {
  if (changingPassword.value) return
  passwordError.value = ''
  if (!user.value?.id) passwordError.value = t('change_password.missing_user')
  else if (!passwords.oldPassword) passwordError.value = t('change_password.old_required')
  else if (passwords.newPassword.length < 3 || passwords.newPassword.length > 128) passwordError.value = t('change_password.length')
  else if (passwords.newPassword === passwords.oldPassword) passwordError.value = t('change_password.different')
  else if (passwords.newPassword !== passwords.confirmPassword) passwordError.value = t('change_password.mismatch')
  if (passwordError.value || !user.value?.id) return
  changingPassword.value = true
  try {
    const id = user.value.id
    await useApi(`v1/admin/system/users/reset-password/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: { id, oldPassword: passwords.oldPassword, newPassword: passwords.newPassword },
    })
    passwordDialogOpen.value = false
    clearPasswordForm()
    ElMessage.success(t('change_password.success'))
  } catch (error) {
    passwordError.value = errorMessage(error)
  } finally {
    changingPassword.value = false
  }
}
const userName = computed(() => user.value?.nameEn || user.value?.username || 'Administrator')
const pageTitle = computed(() => {
  if (typeof route.meta.title === 'string') return route.meta.title
  const segment = route.path.split('/').filter(Boolean).pop()
  return segment ? segment.replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()) : 'dashboard.title'
})

const toggleNavigation = () => {
  if (window.matchMedia('(min-width: 768px)').matches) collapsed.value = !collapsed.value
  else mobileOpen.value = !mobileOpen.value
}

const handleLogout = async () => {
  if (loggingOut.value) return
  loggingOut.value = true
  try {
    await logout()
  } finally {
    loggingOut.value = false
  }
}

watch(() => route.fullPath, () => { mobileOpen.value = false })

// Close the modal when switching to desktop, including its focus trap and overlay.
onMounted(() => {
  const media = window.matchMedia('(min-width: 768px)')
  const closeMobileNavigation = () => { if (media.matches) mobileOpen.value = false }
  media.addEventListener('change', closeMobileNavigation)
  onBeforeUnmount(() => media.removeEventListener('change', closeMobileNavigation))
});

</script>

<template>
  <div class="dashboard-shell min-h-screen bg-slate-50 text-slate-800" :class="{ 'is-collapsed': collapsed }">
    <a href="#main-content" class="sr-only z-[100] rounded bg-white p-3 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">Skip to content</a>

    <aside id="desktop-sidebar" class="dashboard-sidebar fixed inset-y-0 left-0 z-40 hidden md:block">
      <DashboardSidebar :collapsed="collapsed" />
    </aside>

    <el-drawer v-model="mobileOpen" title="Navigation" direction="ltr" size="280px" :with-header="false" :show-close="false" body-class="!p-0">
      <div class="relative h-full">
        <button type="button" aria-label="Close navigation" class="absolute right-2 top-1 z-10 rounded px-2 text-xl text-slate-400 hover:text-slate-700" @click="mobileOpen = false">×</button>
        <DashboardSidebar @navigate="mobileOpen = false" />
      </div>
    </el-drawer>

    <DashboardHeader
      class="dashboard-header fixed right-0 top-0 z-30"
      :title="pageTitle"
      :user-name="userName"
      :collapsed="collapsed"
      :mobile-open="mobileOpen"
      :logging-out="loggingOut"
      @toggle="toggleNavigation"
      @logout="handleLogout"
    >
      <template #menu-options>
        <el-dropdown-item
          @click="profileDialogOpen = true"
        >
          <Icon 
            name="boxicons:user-id-card"
            :size="18"
          /> &nbsp; {{ $t('user.view_profile') }}
        </el-dropdown-item>
        <el-dropdown-item
          @click="passwordDialogOpen = true"
        >
          <Icon 
            name="hugeicons:lock-password"
            :size="18"
          /> &nbsp; {{ $t('change_password.title') }}
        </el-dropdown-item>
      </template>
    </DashboardHeader>

    <main id="main-content" tabindex="-1" class="dashboard-content min-h-screen pt-20">
      <div class="mx-auto w-full max-w-screen-2xl p-4 md:p-4 lg:p-4">
        <slot />
      </div>
    </main>
  </div>
  <el-dialog v-model="profileDialogOpen" :title="$t('user.view_profile')" width="480px" style="max-width: 90vw">
    <dl v-if="user" class="divide-y divide-slate-100 text-sm">
      <div class="flex justify-between gap-4 py-3"><dt class="text-slate-500">{{ $t('user.name_en') }}</dt><dd class="break-words text-right font-medium text-slate-800">{{ user.nameEn || '—' }}</dd></div>
      <div class="flex justify-between gap-4 py-3"><dt class="text-slate-500">{{ $t('user.name_kh') }}</dt><dd class="break-words text-right font-medium text-slate-800">{{ user.nameKh || '—' }}</dd></div>
      <div class="flex justify-between gap-4 py-3"><dt class="text-slate-500">{{ $t('user.username') }}</dt><dd class="break-words text-right font-medium text-slate-800">{{ user.username || '—' }}</dd></div>
      <div v-if="user.email" class="flex justify-between gap-4 py-3"><dt class="text-slate-500">{{ $t('user.email') }}</dt><dd class="break-all text-right font-medium text-slate-800">{{ user.email }}</dd></div>
      <div class="flex justify-between gap-4 py-3"><dt class="text-slate-500">{{ $t('user.status') }}</dt><dd class="font-medium text-slate-800">{{ $t(user.isActive ? 'admin_dashboard.active' : 'admin_dashboard.inactive') }}</dd></div>
    </dl>
    <template #footer><el-button @click="profileDialogOpen = false">{{ $t('app.close') }}</el-button></template>
  </el-dialog>
  <el-dialog
    v-model="passwordDialogOpen"
    :title="$t('change_password.title')"
    width="440px"
    style="max-width: 90vw"
    :close-on-click-modal="!changingPassword"
    :close-on-press-escape="!changingPassword"
    :show-close="!changingPassword"
    @closed="clearPasswordForm"
  >
    <el-form label-position="top" @submit.prevent="changePassword">
      <el-alert v-if="passwordError" :title="passwordError" type="error" :closable="false" class="mb-4" show-icon />
      <el-form-item :label="$t('change_password.old')" required>
        <el-input v-model="passwords.oldPassword" type="password" show-password autocomplete="current-password" :disabled="changingPassword" />
      </el-form-item>
      <el-form-item :label="$t('change_password.new')" required>
        <el-input v-model="passwords.newPassword" type="password" show-password autocomplete="new-password" maxlength="128" :disabled="changingPassword" />
      </el-form-item>
      <el-form-item :label="$t('change_password.confirm')" required>
        <el-input v-model="passwords.confirmPassword" type="password" show-password autocomplete="new-password" maxlength="128" :disabled="changingPassword" />
      </el-form-item>
      <div class="flex justify-end gap-2">
        <el-button :disabled="changingPassword" @click="passwordDialogOpen = false">{{ $t('change_password.cancel') }}</el-button>
        <el-button type="primary" native-type="submit" :loading="changingPassword">{{ $t('change_password.submit') }}</el-button>
      </div>
    </el-form>
  </el-dialog>
</template>

<style scoped>
.dashboard-shell {
  --sidebar-width: 280px;
  --navigation-motion: 280ms cubic-bezier(0.4, 0, 0.2, 1);
}
.dashboard-shell.is-collapsed { --sidebar-width: 80px; }
.dashboard-sidebar { width: var(--sidebar-width); }
.dashboard-header { left: 0; }
@media (min-width: 768px) {
  .dashboard-header { left: var(--sidebar-width); }
  .dashboard-content { margin-left: var(--sidebar-width); }
}
@media (prefers-reduced-motion: no-preference) {
  .dashboard-sidebar { transition: width var(--navigation-motion); }
  .dashboard-header { transition: left var(--navigation-motion); }
  .dashboard-content { transition: margin-left var(--navigation-motion); }
}
</style>
