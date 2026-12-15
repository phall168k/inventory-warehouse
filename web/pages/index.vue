<script setup lang="ts">
import OfficerDashboard from '~/components/dashboards/OfficerDashboard.vue'
import ManagerDashoard from '~/components/dashboards/ManagerDashoard.vue'
import AdminDashboard from '~/components/dashboards/AdminDashboard.vue'
const { hashPermission } = useAuth();
const auth = useAuth();
</script>
<template>
    <template v-if="auth.user.value?.isSuperUser || auth.permissions.value.includes('system-administrator-dashboard')">
        <AdminDashboard />
    </template>
    <template v-else-if="auth.permissions.value.includes('inventory-manager-dashboard')">
        <ManagerDashoard />
    </template>
    <template v-else>
        <OfficerDashboard v-if="hashPermission('inventory-officer-dashboard')" />
        <div v-else class="rounded-2xl border border-slate-200 bg-white p-8">
            <h1 class="text-xl font-semibold">{{ $t('officer_dashboard.welcome_generic') }}</h1>
            <p class="mt-2 text-sm text-slate-500">{{ $t('officer_dashboard.navigation_hint') }}</p>
        </div>
    </template>
</template>
