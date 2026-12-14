<script setup lang="ts">
import en from 'element-plus/es/locale/lang/en'
import km from 'element-plus/es/locale/lang/km'
import 'dayjs/locale/km'
interface Alert {
    id: string;
    productName: string;
    warehouseName: string;
    warehouseNameKh: string;
    productNameKh: string;
    balance: number;
    minStock: number
}
interface Dashboard {
    warehouses: {
        id: string;
        code: string;
        nameEn: string;
        nameKh: string
    }[];
    statistics: {
        total: number;
        draft: number;
        posted: number;
        cancelled: number
    }
    breakdown: {
        type: string;
        total: number
    }[];
    openingMovements: number
    trend: {
        date: string;
        total: number
    }[]
    recent: {
        id: string;
        documentNumber: string;
        type: string;
        status: string;
        createdAt: string
    }[]
    lowStock: Alert[];
    outOfStock: Alert[]
}
const { user, hashPermission } = useAuth()
const { t, locale } = useI18n()
const localName = (en: string, kh?: string) => locale.value === 'km' ? kh || en : en
const dateLocale = computed(() => locale.value === 'km' ? 'km-KH' : 'en-US')
const transactionLabel = (type: string) => t(`officer_dashboard.transaction_types.${type.toLowerCase()}`)
const statusLabel = (status: string) => t(`officer_dashboard.statuses.${status.toLowerCase()}`)
const data = ref<Dashboard | null>(null)
const loading = ref(false)
const error = ref('')
const warehouseId = ref('')
const dates = ref<[string, string] | null>(null)
let version = 0
async function load() {
    const current = ++version
    loading.value = true; error.value = ''
    try {
        const result = await useApi<Dashboard>('v1/admin/dashboards/officer', {
            query: {
                warehouseId: warehouseId.value || undefined,
                startDate: dates.value?.[0], endDate: dates.value?.[1]
            }
        });
        if (current === version) data.value = result.payload
    } catch {
        if (current === version) error.value = 'officer_dashboard.load_error'
    } finally {
        if (current === version) loading.value = false
    }
}
const actions = [
    {
        label: 'officer_dashboard.stock_receipts',
        permission: 'stock-receipt-read',
        path: '/admin/inventory/stock-receipts'
    },
    {
        label: 'officer_dashboard.stock_issues',
        permission: 'stock-issue-read',
        path: '/admin/inventory/stock-issues'
    },
    {
        label: 'officer_dashboard.stock_transfers',
        permission: 'stock-transfer-read',
        path: '/admin/inventory/stock-transfers'
    },
    {
        label: 'officer_dashboard.stock_adjustments',
        permission: 'stock-adjustment-read',
        path: '/admin/inventory/stock-adjustments'
    },
    {
        label: 'officer_dashboard.stock_balances',
        permission: 'stock-read',
        path: '/admin/inventory/stocks'
    },
]
const allowed = computed(() => actions.filter(action => hashPermission(action.permission)))
const cards = computed(() => [
    {
        label: 'officer_dashboard.my_documents',
        value: data.value?.statistics.total,
        icon: 'lucide:files'
    },
    {
        label: 'officer_dashboard.my_drafts',
        value: data.value?.statistics.draft,
        icon: 'lucide:file-pen-line'
    },
    {
        label: 'officer_dashboard.my_posted',
        value: data.value?.statistics.posted,
        icon: 'lucide:circle-check'
    },
    {
        label: 'officer_dashboard.my_cancelled',
        value: data.value?.statistics.cancelled,
        icon: 'lucide:circle-x'
    },
])
const breakdown = computed(() => [
    'Receipt',
    'Issue',
    'Transfer',
    'Adjustment'
].map(type => ({ type, total: data.value?.breakdown.find(item => item.type === type)?.total ?? 0 })))
const maximum = computed(() => Math.max(1, ...(data.value?.trend.map(item => item.total) ?? [])))
onMounted(load)
</script>

<template>
    <el-config-provider :locale="locale === 'km' ? km : en">
        <div class="space-y-6">
            <div class="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <p class="text-sm font-medium text-indigo-600">{{ $t('officer_dashboard.workspace') }}</p>
                    <h1 class="mt-1 text-2xl font-semibold text-slate-900">{{ $t('officer_dashboard.welcome', {
                        name:
                            localName(user?.nameEn || user?.username || '', user?.nameKh) }) }}</h1>
                    <p class="mt-1 text-sm text-slate-500">{{ $t('officer_dashboard.intro') }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2">
                    <el-select v-model="warehouseId" :placeholder="$t('officer_dashboard.all_warehouses')" clearable
                        class="!w-52" :aria-label="$t('officer_dashboard.warehouse')" @change="load">
                        <el-option v-for="warehouse in data?.warehouses ?? []" :key="warehouse.id"
                            :label="localName(warehouse.nameEn, warehouse.nameKh)" :value="warehouse.id" />
                    </el-select>
                    <el-date-picker v-model="dates" type="daterange" value-format="YYYY-MM-DD"
                        :start-placeholder="$t('officer_dashboard.start_date')"
                        :end-placeholder="$t('officer_dashboard.end_date')" @change="load" />
                    <el-button :loading="loading" @click="load">
                        {{ $t('app.refresh') }}
                    </el-button>
                </div>
            </div>
            <el-alert v-if="error" :title="$t(error)" type="error" :closable="false" show-icon />
            <div v-if="loading && !data" class="py-20 text-center text-slate-500">
                {{ $t('officer_dashboard.loading') }}
            </div>
            <template v-if="data">
                <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <div v-for="card in cards" :key="card.label"
                        class="rounded-2xl border border-slate-200 bg-white p-5">
                        <div class="flex items-center justify-between">
                            <span class="text-sm font-medium text-slate-500">{{ $t(card.label) }}</span>
                            <span class="rounded-xl bg-indigo-50 p-2.5 text-indigo-600">
                                <Icon :name="card.icon" size="20" />
                            </span>
                        </div>
                        <p class="mt-4 text-3xl font-semibold text-slate-900">{{ card.value }}</p>
                    </div>
                </div>
                <div class="grid gap-5 xl:grid-cols-3">
                    <section class="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 class="font-semibold">{{ $t('officer_dashboard.breakdown') }}</h2>
                        <p class="mt-1 text-xs text-slate-500">{{ $t('officer_dashboard.period_documents') }}</p>
                        <div class="mt-5 space-y-4">
                            <div v-for="item in breakdown" :key="item.type">
                                <div class="mb-1 flex justify-between text-sm">
                                    <span>{{ transactionLabel(item.type) }}</span>
                                    <span>{{ item.total }}</span>
                                </div>
                                <div class="h-2 rounded-full bg-slate-100">
                                    <div class="h-2 rounded-full bg-indigo-500"
                                        :style="{ width: `${data.statistics.total ? item.total / data.statistics.total * 100 : 0}%` }" />
                                </div>
                            </div>
                            <p class="text-xs text-slate-500">{{ $t('officer_dashboard.opening_movements', {
                                count:
                                data.openingMovements }) }}</p>
                        </div>
                    </section>
                    <section class="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
                        <h2 class="font-semibold">{{ $t('officer_dashboard.trend') }}</h2>
                        <p class="mt-1 text-xs text-slate-500">{{ $t('officer_dashboard.daily_counts') }}</p>
                        <div v-if="data.trend.length"
                            class="mt-5 flex h-40 items-end gap-2 overflow-x-auto border-b border-slate-100">
                            <div v-for="point in data.trend" :key="point.date"
                                class="flex min-w-10 flex-1 flex-col items-center justify-end gap-1"
                                :title="`${point.date}: ${point.total}`">
                                <span class="text-xs">{{ point.total }}</span>
                                <div class="w-full max-w-10 rounded-t-md bg-indigo-400"
                                    :style="{ height: `${point.total / maximum * 110}px` }" />
                                <span class="pb-1 text-[10px] text-slate-400">{{ point.date.slice(5) }}</span>
                            </div>
                        </div>
                        <p v-else class="py-12 text-center text-sm text-slate-400">{{
                            $t('officer_dashboard.no_transactions_period') }}</p>
                    </section>
                </div>
                <div class="grid gap-5 xl:grid-cols-3">
                    <section class="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 class="font-semibold">{{ $t('officer_dashboard.assigned_warehouses') }} <span
                                class="text-sm text-slate-400">{{ data.warehouses.length }}</span></h2>
                        <div v-if="data.warehouses.length" class="mt-4 space-y-3">
                            <div v-for="warehouse in data.warehouses" :key="warehouse.id"
                                class="rounded-xl bg-slate-50 p-3">
                                <p class="text-sm font-medium">{{ localName(warehouse.nameEn, warehouse.nameKh) }}</p>
                                <p class="text-xs text-slate-500">{{ warehouse.code }}</p>
                            </div>
                        </div>
                        <p v-else class="mt-4 text-sm text-slate-400">{{ $t('officer_dashboard.no_warehouses') }}</p>
                    </section>
                    <section class="rounded-2xl border border-slate-200 bg-white p-5 xl:col-span-2">
                        <h2 class="font-semibold">{{ $t('officer_dashboard.recent') }}</h2>
                        <p class="mt-1 text-xs text-slate-500">{{ $t('officer_dashboard.latest_documents') }}</p>
                        <el-table :data="data.recent" class="mt-3"
                            :empty-text="$t('officer_dashboard.no_transactions')"><el-table-column prop="documentNumber"
                                :label="$t('officer_dashboard.document')" min-width="160" /><el-table-column
                                :label="$t('officer_dashboard.type')" min-width="110"><template #default="{ row }">{{
                                    transactionLabel(row.type) }}</template></el-table-column><el-table-column
                                :label="$t('officer_dashboard.status')" min-width="110"><template #default="{ row }">{{
                                    statusLabel(row.status) }}</template></el-table-column><el-table-column
                                :label="$t('officer_dashboard.created')" min-width="150"><template #default="{ row }">{{
                                    new Date(row.createdAt).toLocaleDateString(dateLocale)
                                    }}</template></el-table-column></el-table>
                    </section>
                </div>
                <div class="grid gap-5 lg:grid-cols-2">
                    <section
                        v-for="group in [{ title: 'officer_dashboard.low_stock', items: data.lowStock }, { title: 'officer_dashboard.out_of_stock', items: data.outOfStock }]"
                        :key="group.title" class="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 class="font-semibold">{{ $t(group.title) }} <span class="text-sm text-slate-400">{{
                                group.items.length
                                }}</span></h2><el-table :data="group.items" class="mt-3"
                            :empty-text="$t('officer_dashboard.no_alerts')"><el-table-column
                                :label="$t('officer_dashboard.product')" min-width="140"><template #default="{ row }">{{
                                    localName(row.productName, row.productNameKh)
                                    }}</template></el-table-column><el-table-column
                                :label="$t('officer_dashboard.warehouse')" min-width="130"><template
                                    #default="{ row }">{{ localName(row.warehouseName, row.warehouseNameKh)
                                    }}</template></el-table-column><el-table-column prop="balance"
                                :label="$t('officer_dashboard.balance')" width="90" /><el-table-column prop="minStock"
                                :label="$t('officer_dashboard.minimum')" width="90" /></el-table>
                    </section>
                </div>
                <section class="rounded-2xl border border-slate-200 bg-white p-5">
                    <h2 class="font-semibold">{{ $t('officer_dashboard.quick_actions') }}</h2>
                    <div v-if="allowed.length" class="mt-4 flex flex-wrap gap-3">
                        <NuxtLink v-for="action in allowed" :key="action.path" :to="action.path"
                            class="rounded-xl border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-600">
                            {{ $t(action.label) }} →</NuxtLink>
                    </div>
                    <p v-else class="mt-3 text-sm text-slate-400">{{ $t('officer_dashboard.no_actions') }}</p>
                </section>
                <p class="text-xs text-slate-400">{{ $t('officer_dashboard.filter_note') }}</p>
            </template>
        </div>
    </el-config-provider>
</template>
