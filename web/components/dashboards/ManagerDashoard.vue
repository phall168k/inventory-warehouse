<script setup lang="ts">
import en from 'element-plus/es/locale/lang/en'
import km from 'element-plus/es/locale/lang/km'
import 'dayjs/locale/km'

type Dashboard = {
  warehouses: {
    id: string
    code: string
    nameEn: string
    nameKh: string
  }[]
  statistics: {
    total: number
    draft: number
    posted: number
    cancelled: number
  }
  inventory: {
    products: number
    lowStock: number
    outOfStock: number
  }
  breakdown: { type: string; total: number }[]
  pending: { type: string; total: number }[]
  weekly: { week: string; receipts: number; issues: number }[]
  officers: {
    id: string
    nameEn: string
    nameKh: string
    warehouses: string[]
    draft: number
    posted: number
    total: number
  }[]
}

const { hashPermission } = useAuth()
const { t, locale } = useI18n()

const data = ref<Dashboard | null>(null)
const warehouseId = ref('')
const dates = ref<[string, string] | null>(null)
const loading = ref(false)
const error = ref(false)

let version = 0

const name = (enName: string, khName: string) =>
  locale.value === 'km' ? khName || enName : enName

const typeName = (type: string) =>
  t(`officer_dashboard.transaction_types.${type.toLowerCase()}`)

const countType = (type: string) =>
  data.value?.breakdown.find(item => item.type === type)?.total ?? 0

const pendingCount = (type: string) =>
  data.value?.pending.find(item => item.type === type)?.total ?? 0

const dateLocale = computed(() =>
  locale.value === 'km' ? 'km-KH' : 'en-US',
)

const weekLabel = (week: string) =>
  new Date(`${week}T00:00:00Z`).toLocaleDateString(dateLocale.value, {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })

async function load() {
  const current = ++version

  loading.value = true
  error.value = false

  try {
    const response = await useApi<Dashboard>('v1/admin/dashboards/manager', {
      query: {
        warehouseId: warehouseId.value || undefined,
        startDate: dates.value?.[0],
        endDate: dates.value?.[1],
      },
    })

    if (current === version) {
      data.value = response.payload
    }
  } catch {
    if (current === version) {
      error.value = true
      data.value = null
    }
  } finally {
    if (current === version) {
      loading.value = false
    }
  }
}

const cards = computed(() => [
  {
    key: 'total_products',
    value: data.value?.inventory.products ?? 0,
    icon: 'lucide:box',
    color: 'bg-indigo-50 text-indigo-600',
  },
  {
    key: 'assigned_warehouses',
    value: warehouseId.value ? 1 : data.value?.warehouses.length ?? 0,
    icon: 'lucide:warehouse',
    color: 'bg-sky-50 text-sky-600',
  },
  {
    key: 'pending_transactions',
    value: data.value?.statistics.draft ?? 0,
    icon: 'lucide:clock-3',
    color: 'bg-orange-50 text-orange-600',
  },
  {
    key: 'posted_transactions',
    value: data.value?.statistics.posted ?? 0,
    icon: 'lucide:circle-check',
    color: 'bg-green-50 text-green-600',
  },
  {
    key: 'low_positions',
    value: data.value?.inventory.lowStock ?? 0,
    icon: 'lucide:triangle-alert',
    color: 'bg-orange-50 text-orange-600',
  },
  {
    key: 'out_positions',
    value: data.value?.inventory.outOfStock ?? 0,
    icon: 'lucide:package-x',
    color: 'bg-red-50 text-red-600',
  },
  {
    key: 'receipts',
    value: countType('Receipt'),
    icon: 'lucide:download',
    color: 'bg-green-50 text-green-600',
  },
  {
    key: 'issues',
    value: countType('Issue'),
    icon: 'lucide:upload',
    color: 'bg-purple-50 text-purple-600',
  },
])

const pendingTypes = [
  { type: 'Opening', icon: 'lucide:package-open' },
  {
    type: 'Receipt',
    icon: 'lucide:download',
    path: '/admin/inventory/stock-receipts',
    permission: 'stock-receipt-read',
  },
  {
    type: 'Issue',
    icon: 'lucide:upload',
    path: '/admin/inventory/stock-issues',
    permission: 'stock-issue-read',
  },
  {
    type: 'Transfer',
    icon: 'lucide:arrow-left-right',
    path: '/admin/inventory/stock-transfers',
    permission: 'stock-transfer-read',
  },
  {
    type: 'Adjustment',
    icon: 'lucide:sliders-horizontal',
    path: '/admin/inventory/stock-adjustments',
    permission: 'stock-adjustment-read',
  },
]

const actions = [
  {
    key: 'review_transactions',
    icon: 'lucide:clipboard-check',
    path: '#pending-review',
    permissions: [
      'stock-receipt-read',
      'stock-issue-read',
      'stock-transfer-read',
      'stock-adjustment-read',
    ],
  },
  {
    key: 'stock_balance',
    icon: 'lucide:boxes',
    path: '/admin/inventory/stocks',
    permissions: ['stock-read'],
  },
  {
    key: 'stock_movement',
    icon: 'lucide:arrow-left-right',
    path: '/admin/inventory/stock-movements',
    permissions: ['stock-movement-read'],
  },
  {
    key: 'inventory_reports',
    icon: 'lucide:file-chart-column',
    report: true,
    permissions: ['stock-read'],
  },
  {
    key: 'manage_products',
    icon: 'lucide:box',
    path: '/admin/master-data/products',
    permissions: ['product-read'],
  },
  {
    key: 'warehouse_overview',
    icon: 'lucide:warehouse',
    path: '/admin/master-data/warehouses',
    permissions: ['warehouse-read'],
  },
]

const availableActions = computed(() =>
  actions.filter(action =>
    action.permissions.some(permission => hashPermission(permission)),
  ),
)

const chartMax = computed(() =>
  Math.max(
    1,
    ...(data.value?.weekly.flatMap(week => [week.receipts, week.issues]) ?? []),
  ),
)

const statusItems = computed(() => [
  {
    key: 'cancelled',
    value: data.value?.statistics.cancelled ?? 0,
    color: '#f28b59',
  },
  {
    key: 'draft',
    value: data.value?.statistics.draft ?? 0,
    color: '#70c98a',
  },
  {
    key: 'posted',
    value: data.value?.statistics.posted ?? 0,
    color: '#619ff2',
  },
])

const donut = computed(() => {
  const total = data.value?.statistics.total ?? 0

  if (!total) return '#e2e8f0'

  const cancelled = ((data.value?.statistics.cancelled ?? 0) / total) * 100
  const draftEnd =
    cancelled + ((data.value?.statistics.draft ?? 0) / total) * 100

  return `conic-gradient(#f28b59 0% ${cancelled}%, #70c98a ${cancelled}% ${draftEnd}%, #619ff2 ${draftEnd}% 100%)`
})

function exportReport() {
  if (!data.value) return

  const csv = [
    ['Metric', 'Count'],
    ...cards.value.map(card => [t(`manager_dashboard.${card.key}`), card.value]),
  ]
    .map(row =>
      row.map(value => `"${String(value).replace(/"/g, '""')}"`).join(','),
    )
    .join('\r\n')

  const url = URL.createObjectURL(
    new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }),
  )

  const link = document.createElement('a')
  link.href = url
  link.download = 'inventory-summary.csv'
  link.click()

  URL.revokeObjectURL(url)
}

onMounted(load)
</script>

<template>
  <el-config-provider :locale="locale === 'km' ? km : en">
    <div class="space-y-5">
      <!-- Header and filters -->
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="text-2xl font-semibold text-slate-900">
            {{ $t('manager_dashboard.workspace') }}
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ $t('manager_dashboard.intro') }}
          </p>
        </div>

        <div class="flex flex-wrap gap-2">
          <el-select
            v-model="warehouseId"
            class="!w-52"
            clearable
            :placeholder="$t('officer_dashboard.all_warehouses')"
            :aria-label="$t('officer_dashboard.warehouse')"
            @change="load"
          >
            <el-option
              v-for="w in data?.warehouses ?? []"
              :key="w.id"
              :label="name(w.nameEn, w.nameKh)"
              :value="w.id"
            />
          </el-select>

          <el-date-picker
            v-model="dates"
            type="daterange"
            value-format="YYYY-MM-DD"
            :start-placeholder="$t('officer_dashboard.start_date')"
            :end-placeholder="$t('officer_dashboard.end_date')"
            @change="load"
          />

          <el-button :loading="loading" @click="load">
            {{ $t('app.refresh') }}
          </el-button>
        </div>
      </div>

      <el-alert
        v-if="error"
        :title="$t('officer_dashboard.load_error')"
        type="error"
        :closable="false"
        show-icon
      />

      <div v-if="loading && !data" class="py-16 text-center text-slate-500">
        {{ $t('officer_dashboard.loading') }}
      </div>

      <template v-if="data">
        <!-- KPI cards -->
        <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div
            v-for="card in cards"
            :key="card.key"
            class="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div class="flex items-center gap-3">
              <span class="rounded-lg p-2" :class="card.color">
                <Icon :name="card.icon" size="18" />
              </span>
              <span class="text-sm text-slate-500">
                {{ $t(`manager_dashboard.${card.key}`) }}
              </span>
            </div>

            <p class="mt-3 text-2xl font-semibold text-slate-900">
              {{ card.value }}
            </p>
          </div>
        </div>

        <div class="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
          <!-- Pending review -->
          <section id="pending-review" class="border-b border-slate-200 pb-6">
            <h2 class="font-semibold">
              {{ $t('manager_dashboard.pending_review_title') }}
            </h2>

            <div class="mt-4 space-y-4">
              <div
                v-for="item in pendingTypes"
                :key="item.type"
                class="flex items-center justify-between gap-3 text-sm"
              >
                <div class="flex items-center gap-3">
                  <Icon :name="item.icon" class="text-slate-500" size="17" />

                  <NuxtLink
                    v-if="item.path && item.permission && hashPermission(item.permission)"
                    :to="item.path"
                    class="hover:text-indigo-600 hover:underline"
                  >
                    {{ typeName(item.type) }}
                  </NuxtLink>
                  <span v-else>{{ typeName(item.type) }}</span>
                </div>

                <span
                  v-if="item.type === 'Opening'"
                  class="text-slate-400"
                  :title="$t('manager_dashboard.opening_unavailable')"
                >
                  {{ $t('manager_dashboard.unavailable_short') }}
                </span>
                <span v-else class="font-medium text-orange-700">
                  {{ $t('manager_dashboard.draft_count', { count: pendingCount(item.type) }) }}
                </span>
              </div>
            </div>
          </section>

          <!-- Weekly receipts and issues -->
          <section class="border-b border-slate-200 py-6">
            <h2 class="font-semibold">
              {{ $t('manager_dashboard.receipt_issue') }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              {{ $t('manager_dashboard.weekly_note') }}
            </p>

            <div
              v-if="data.weekly.length"
              class="mt-6 flex h-64 items-end gap-4 border-b border-slate-200 px-2 sm:gap-8"
              role="img"
              :aria-label="$t('manager_dashboard.receipt_issue')"
            >
              <div
                v-for="week in data.weekly"
                :key="week.week"
                class="flex min-w-0 flex-1 flex-col items-center gap-2"
              >
                <div class="flex h-52 w-full items-end justify-center gap-1">
                  <div
                    class="w-1/2 max-w-14 rounded-t-md bg-blue-400"
                    :style="{ height: `${(week.receipts / chartMax) * 100}%` }"
                    :title="`${typeName('Receipt')}: ${week.receipts}`"
                  />
                  <div
                    class="w-1/2 max-w-14 rounded-t-md bg-green-400"
                    :style="{ height: `${(week.issues / chartMax) * 100}%` }"
                    :title="`${typeName('Issue')}: ${week.issues}`"
                  />
                </div>

                <span class="text-xs text-slate-500">
                  {{ weekLabel(week.week) }}
                </span>
              </div>
            </div>

            <p v-else class="py-12 text-center text-sm text-slate-400">
              {{ $t('officer_dashboard.no_transactions_period') }}
            </p>

            <div class="mt-5 flex justify-center gap-6 text-xs text-slate-600">
              <span>
                <i class="mr-1 inline-block h-2 w-2 rounded-full bg-blue-400" />
                {{ $t('manager_dashboard.receipt_documents') }}
              </span>
              <span>
                <i class="mr-1 inline-block h-2 w-2 rounded-full bg-green-400" />
                {{ $t('manager_dashboard.issue_documents') }}
              </span>
            </div>
          </section>

          <!-- Status summary -->
          <section class="border-b border-slate-200 py-6">
            <h2 class="font-semibold">
              {{ $t('manager_dashboard.status_summary') }}
            </h2>

            <div
              class="mx-auto mt-8 flex h-48 w-48 items-center justify-center rounded-full sm:h-56 sm:w-56"
              :style="{ background: donut }"
              role="img"
              :aria-label="statusItems.map(item => `${$t(`officer_dashboard.statuses.${item.key}`)}: ${item.value}`).join(', ')"
            >
              <div
                class="flex h-24 w-24 items-center justify-center rounded-full bg-white text-sm font-semibold text-slate-500 sm:h-28 sm:w-28"
              >
                {{ data.statistics.total }}
              </div>
            </div>

            <div class="mt-6 flex flex-wrap justify-center gap-5 text-xs text-slate-600">
              <span v-for="item in statusItems" :key="item.key">
                <i
                  class="mr-1 inline-block h-2 w-2 rounded-full"
                  :style="{ background: item.color }"
                />
                {{ $t(`officer_dashboard.statuses.${item.key}`) }}
                ({{ item.value }})
              </span>
            </div>
          </section>

          <!-- Officer overview -->
          <section class="border-b border-slate-200 py-6">
            <h2 class="font-semibold">
              {{ $t('manager_dashboard.officer_overview') }}
            </h2>

            <el-table
              :data="data.officers"
              class="mt-3"
              :empty-text="$t('officer_dashboard.no_transactions')"
            >
              <el-table-column
                :label="$t('manager_dashboard.officer')"
                min-width="150"
              >
                <template #default="{ row }">
                  <div>{{ name(row.nameEn, row.nameKh) }}</div>
                  <div class="text-xs text-slate-400">
                    {{ row.warehouses.join(', ') }}
                  </div>
                </template>
              </el-table-column>

              <el-table-column
                prop="draft"
                :label="$t('officer_dashboard.statuses.draft')"
                align="right"
              />
              <el-table-column
                prop="posted"
                :label="$t('officer_dashboard.statuses.posted')"
                align="right"
              />
              <el-table-column
                prop="total"
                :label="$t('manager_dashboard.total')"
                align="right"
              />
            </el-table>
          </section>

          <!-- Quick actions -->
          <section class="pt-6">
            <h2 class="font-semibold">
              {{ $t('officer_dashboard.quick_actions') }}
            </h2>

            <div class="mt-4 grid gap-2 sm:grid-cols-2">
              <template v-for="action in availableActions" :key="action.key">
                <button
                  v-if="action.report"
                  type="button"
                  class="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-left text-sm hover:border-indigo-300 hover:text-indigo-600"
                  @click="exportReport"
                >
                  <Icon :name="action.icon" size="17" />
                  {{ $t(`manager_dashboard.${action.key}`) }}
                </button>

                <NuxtLink
                  v-else
                  :to="action.path"
                  class="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm hover:border-indigo-300 hover:text-indigo-600"
                >
                  <Icon :name="action.icon" size="17" />
                  {{ $t(`manager_dashboard.${action.key}`) }}
                </NuxtLink>
              </template>
            </div>

            <p v-if="!availableActions.length" class="mt-3 text-sm text-slate-400">
              {{ $t('officer_dashboard.no_actions') }}
            </p>
          </section>

          <p class="mt-5 text-xs text-slate-400">
            {{ $t('officer_dashboard.filter_note') }}
          </p>
        </div>
      </template>
    </div>
  </el-config-provider>
</template>
