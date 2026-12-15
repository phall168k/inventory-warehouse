<script setup lang="ts">
import en from 'element-plus/es/locale/lang/en'
import km from 'element-plus/es/locale/lang/km'
import 'dayjs/locale/km'

type Warehouse = {
  id: string
  code: string
  nameEn: string
  nameKh: string
  positions: number
  products: number
  lowStock: number
  outOfStock: number
}

type Dashboard = {
  warehouses: Warehouse[]
  users: {
    total: number
    active: number
    inactive: number
  }
  system: {
    roles: number
    permissions: number
  }
  master: {
    products: number
    categories: number
    uoms: number
    warehouses: number
  }
  roleDistribution: {
    id: string
    nameEn: string
    nameKh: string
    users: number
  }[]
  inventory: {
    positions: number
    products: number
    lowStock: number
    outOfStock: number
  }
  transactions: {
    type: string
    total: number
    draft: number
    posted: number
    cancelled: number
  }[]
  warehouseStats: Warehouse[]
  stockBalances: {
    id: string
    productCode: string
    productName: string
    productNameKh: string
    warehouseName: string
    warehouseNameKh: string
    balance: number
    minStock: number
  }[]
}

type HealthService = 'api' | 'postgres' | 'redis' | 'minio'
type HealthStatus = 'healthy' | 'unhealthy'
type Health = Record<HealthService, HealthStatus>

const { hashPermission } = useAuth()
const { locale } = useI18n()

const data = ref<Dashboard | null>(null)
const health = ref<Health | null>(null)
const warehouseId = ref('')

const loading = ref(false)
const healthLoading = ref(false)
const error = ref(false)
const healthError = ref(false)

let version = 0
let healthVersion = 0

const name = (enName: string, khName?: string) =>
  locale.value === 'km' ? khName || enName : enName

async function load() {
  const current = ++version

  loading.value = true
  error.value = false

  try {
    const response = await useApi<Dashboard>(
      'v1/admin/dashboards/administrator',
      {
        query: {
          warehouseId: warehouseId.value || undefined,
        },
      },
    )

    if (version === current) {
      data.value = response.payload
    }
  } catch {
    if (version === current) {
      data.value = null
      error.value = true
    }
  } finally {
    if (version === current) {
      loading.value = false
    }
  }
}

async function loadHealth() {
  const current = ++healthVersion

  healthLoading.value = true
  healthError.value = false

  try {
    const response = await useApi<Health>(
      'v1/admin/dashboards/administrator/health',
    )

    if (current === healthVersion) {
      health.value = response.payload
    }
  } catch {
    if (current === healthVersion) {
      health.value = null
      healthError.value = true
    }
  } finally {
    if (current === healthVersion) {
      healthLoading.value = false
    }
  }
}

function refresh() {
  void load()
  void loadHealth()
}

const overview = computed(() => [
  {
    label: 'admin_dashboard.users',
    value: data.value?.users.total,
    icon: 'lucide:users',
    color: 'bg-blue-50 text-blue-600',
  },
  {
    label: 'admin_dashboard.roles',
    value: data.value?.system.roles,
    icon: 'lucide:shield-check',
    color: 'bg-violet-50 text-violet-600',
  },
  {
    label: 'admin_dashboard.products',
    value: data.value?.master.products,
    icon: 'lucide:package',
    color: 'bg-emerald-50 text-emerald-600',
  },
  {
    label: 'admin_dashboard.warehouses',
    value: data.value?.master.warehouses,
    icon: 'lucide:warehouse',
    color: 'bg-amber-50 text-amber-600',
  },
])

const masterItems = computed(() => [
  { label: 'admin_dashboard.products', value: data.value?.master.products },
  { label: 'admin_dashboard.categories', value: data.value?.master.categories },
  { label: 'admin_dashboard.uoms', value: data.value?.master.uoms },
  { label: 'admin_dashboard.warehouses', value: data.value?.master.warehouses },
])

const inventoryItems = computed(() => [
  { label: 'admin_dashboard.stock_positions', value: data.value?.inventory.positions },
  { label: 'admin_dashboard.stocked_products', value: data.value?.inventory.products },
  { label: 'admin_dashboard.low_stock', value: data.value?.inventory.lowStock },
  { label: 'admin_dashboard.out_stock', value: data.value?.inventory.outOfStock },
])

const transactionTypes = ['Receipt', 'Issue', 'Transfer', 'Adjustment']

const transaction = (type: string) =>
  data.value?.transactions.find((item) => item.type === type) ?? {
    type,
    total: 0,
    draft: 0,
    posted: 0,
    cancelled: 0,
  }

const actions = [
  {
    label: 'admin_dashboard.manage_users',
    path: '/admin/system/users',
    permission: 'user-read',
    icon: 'lucide:users',
  },
  {
    label: 'admin_dashboard.manage_roles',
    path: '/admin/system/roles',
    permission: 'role-read',
    icon: 'lucide:shield',
  },
  {
    label: 'admin_dashboard.manage_permissions',
    path: '/admin/system/roles',
    permission: 'role-read',
    icon: 'lucide:key-round',
  },
  {
    label: 'admin_dashboard.manage_warehouses',
    path: '/admin/master-data/warehouses',
    permission: 'warehouse-read',
    icon: 'lucide:warehouse',
  },
]

const allowed = computed(() =>
  actions.filter((action) => hashPermission(action.permission)),
)

const healthServices: { key: HealthService; label: string }[] = [
  { key: 'api', label: 'API' },
  { key: 'postgres', label: 'PostgreSQL' },
  { key: 'redis', label: 'Redis' },
  { key: 'minio', label: 'MinIO' },
]

onMounted(refresh)
</script>

<template>
  <el-config-provider :locale="locale === 'km' ? km : en">
    <div class="space-y-6">
      <header class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="text-sm font-medium text-indigo-600">
            {{ $t('admin_dashboard.workspace') }}
          </p>
          <h1 class="mt-1 text-2xl font-semibold text-slate-900">
            {{ $t('admin_dashboard.title') }}
          </h1>
          <p class="mt-1 text-sm text-slate-500">
            {{ $t('admin_dashboard.subtitle') }}
          </p>
        </div>
        <div class="flex flex-wrap gap-2">
          <el-select
            v-model="warehouseId"
            clearable
            class="!w-56"
            :placeholder="$t('admin_dashboard.all_authorized')"
            :aria-label="$t('officer_dashboard.warehouse')"
            @change="load"
          >
            <el-option
              v-for="warehouse in data?.warehouses ?? []"
              :key="warehouse.id"
              :label="name(warehouse.nameEn, warehouse.nameKh)"
              :value="warehouse.id"
            />
          </el-select>
          <el-button :loading="loading || healthLoading" @click="refresh">
            {{ $t('app.refresh') }}
          </el-button>
        </div>
      </header>
      <el-alert
        v-if="error"
        :title="$t('admin_dashboard.load_error')"
        type="error"
        :closable="false"
        show-icon
      />
      <div v-if="loading && !data" class="py-8 text-center text-sm text-slate-500">
        {{ $t('officer_dashboard.loading') }}
      </div>
      <template v-if="data">
        <section>
          <h2 class="mb-3 text-base font-semibold">
            {{ $t('admin_dashboard.system_overview') }}
          </h2>
          <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <article
              v-for="card in overview"
              :key="card.label"
              class="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm text-slate-500">
                  {{ $t(card.label) }}
                </span>
                <span :class="card.color" class="rounded-lg p-2">
                  <Icon :name="card.icon" size="19" />
                </span>
              </div>
              <p class="mt-4 text-3xl font-semibold">
                {{ card.value }}
              </p>
            </article>
          </div>
        </section>
        <div class="grid gap-5 xl:grid-cols-2">
          <section class="rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="font-semibold">
              {{ $t('admin_dashboard.user_statistics') }}
            </h2>
            <div class="mt-5 grid grid-cols-3 gap-3">
              <div
                v-for="key in ['total', 'active', 'inactive'] as const"
                :key="key"
                class="rounded-lg bg-slate-50 p-4"
              >
                <p class="text-sm text-slate-500">
                  {{ $t(`admin_dashboard.${key}`) }}
                </p>
                <p class="mt-2 text-2xl font-semibold">
                  {{ data.users[key] }}
                </p>
              </div>
            </div>
          </section>
          <section class="rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="font-semibold">
              {{ $t('admin_dashboard.roles_permissions') }}
            </h2>
            <div class="mt-4 flex flex-wrap gap-5 text-sm text-slate-500">
              <span>
                {{ $t('admin_dashboard.roles') }}:
                <strong class="text-slate-900">
                  {{ data.system.roles }}
                </strong>
              </span>
              <span>
                {{ $t('admin_dashboard.permissions') }}:
                <strong class="text-slate-900">
                  {{ data.system.permissions }}
                </strong>
              </span>
            </div>
            <el-table
              :data="data.roleDistribution"
              class="mt-2"
              max-height="260"
              :empty-text="$t('app.no_data')"
            >
              <el-table-column :label="$t('admin_dashboard.role')" min-width="150">
                <template #default="{ row }">
                  {{ name(row.nameEn, row.nameKh) }}
                </template>
              </el-table-column>
              <el-table-column prop="users" :label="$t('admin_dashboard.users')" align="right" />
            </el-table>
            <p class="mt-2 text-xs text-slate-400">
              {{ $t('admin_dashboard.role_note') }}
            </p>
          </section>
        </div>
        <div class="grid gap-5 xl:grid-cols-2">
          <section class="rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="font-semibold">
              {{ $t('admin_dashboard.master_overview') }}
            </h2>
            <div class="mt-4 grid grid-cols-2 gap-3">
              <div
                v-for="item in masterItems"
                :key="item.label"
                class="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"
              >
                <span class="text-slate-500">
                  {{ $t(item.label) }}
                </span>
                <strong>
                  {{ item.value }}
                </strong>
              </div>
            </div>
          </section>
          <section class="rounded-xl border border-slate-200 bg-white p-5">
            <h2 class="font-semibold">
              {{ $t('admin_dashboard.inventory_overview') }}
            </h2>
            <div class="mt-4 grid grid-cols-2 gap-3">
              <div
                v-for="item in inventoryItems"
                :key="item.label"
                class="flex justify-between rounded-lg bg-slate-50 p-3 text-sm"
              >
                <span class="text-slate-500">
                  {{ $t(item.label) }}
                </span>
                <strong>
                  {{ item.value }}
                </strong>
              </div>
            </div>
            <p class="mt-3 text-xs text-slate-400">
              {{ $t('admin_dashboard.inventory_note') }}
            </p>
          </section>
        </div>
        <section class="rounded-xl border border-slate-200 bg-white p-5">
          <h2 class="font-semibold">
            {{ $t('admin_dashboard.stock_balances') }}
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            {{ $t('admin_dashboard.balances_note') }}
          </p>
          <el-table
            :data="data.stockBalances"
            class="mt-3"
            max-height="360"
            :empty-text="$t('app.no_data')"
          >
            <el-table-column prop="productCode" :label="$t('manager_dashboard.code')" min-width="100" />
            <el-table-column :label="$t('officer_dashboard.product')" min-width="150">
              <template #default="{ row }">
                {{ name(row.productName, row.productNameKh) }}
              </template>
            </el-table-column>
            <el-table-column :label="$t('officer_dashboard.warehouse')" min-width="150">
              <template #default="{ row }">
                {{ name(row.warehouseName, row.warehouseNameKh) }}
              </template>
            </el-table-column>
            <el-table-column prop="balance" :label="$t('officer_dashboard.balance')" min-width="100" />
            <el-table-column prop="minStock" :label="$t('officer_dashboard.minimum')" min-width="100" />
          </el-table>
        </section>
        <section class="rounded-xl border border-slate-200 bg-white p-5">
          <h2 class="font-semibold">
            {{ $t('admin_dashboard.transactions') }}
          </h2>
          <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <article
              v-for="type in transactionTypes"
              :key="type"
              class="rounded-lg border border-slate-100 p-4"
            >
              <p class="text-sm text-slate-500">
                {{ $t(`officer_dashboard.transaction_types.${type.toLowerCase()}`) }}
              </p>
              <p class="mt-2 text-2xl font-semibold">
                {{ transaction(type).total }}
              </p>
              <p class="mt-2 text-xs text-slate-500">
                {{ $t('officer_dashboard.statuses.draft') }} {{ transaction(type).draft }} · {{ $t('officer_dashboard.statuses.posted') }} {{ transaction(type).posted }} · {{ $t('officer_dashboard.statuses.cancelled') }} {{ transaction(type).cancelled }}
              </p>
            </article>
          </div>
        </section>
        <section class="rounded-xl border border-slate-200 bg-white p-5">
          <h2 class="font-semibold">
            {{ $t('admin_dashboard.warehouse_overview') }}
          </h2>
          <p class="mt-1 text-xs text-slate-500">
            {{ $t('admin_dashboard.warehouse_scope') }}
          </p>
          <el-table
            :data="data.warehouseStats"
            class="mt-3"
            :empty-text="$t('officer_dashboard.no_warehouses')"
          >
            <el-table-column prop="code" :label="$t('manager_dashboard.code')" min-width="100" />
            <el-table-column :label="$t('officer_dashboard.warehouse')" min-width="150">
              <template #default="{ row }">
                {{ name(row.nameEn, row.nameKh) }}
              </template>
            </el-table-column>
            <el-table-column
              prop="positions"
              :label="$t('admin_dashboard.stock_positions')"
              min-width="130"
            />
            <el-table-column prop="products" :label="$t('admin_dashboard.products')" min-width="100" />
            <el-table-column prop="lowStock" :label="$t('admin_dashboard.low_stock')" min-width="110" />
            <el-table-column prop="outOfStock" :label="$t('admin_dashboard.out_stock')" min-width="120" />
          </el-table>
        </section>
      </template>
      <section class="rounded-xl border border-slate-200 bg-white p-5">
        <div class="flex items-center justify-between gap-3">
          <div>
            <h2 class="font-semibold">
              {{ $t('admin_dashboard.system_health') }}
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              {{ $t('admin_dashboard.health_note') }}
            </p>
          </div>
          <el-button :loading="healthLoading" @click="loadHealth">
            {{ $t('app.refresh') }}
          </el-button>
        </div>
        <p v-if="healthError" role="alert" class="mt-3 text-sm text-rose-600">
          {{ $t('admin_dashboard.health_error') }}
        </p>
        <div class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div
            v-for="item in healthServices"
            :key="item.key"
            class="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-sm"
          >
            <span>
              {{ item.label }}
            </span>
            <span
              v-if="health"
              class="flex items-center gap-1.5"
              :class="health[item.key] === 'healthy' ? 'text-emerald-700' : 'text-rose-700'"
            >
              <i
                class="h-2 w-2 rounded-full"
                :class="health[item.key] === 'healthy' ? 'bg-emerald-500' : 'bg-rose-500'"
              />
              {{ $t(`admin_dashboard.${health[item.key]}`) }}
            </span>
            <span v-else class="text-slate-400">
              {{ $t(healthLoading ? 'admin_dashboard.checking' : 'admin_dashboard.unknown') }}
            </span>
          </div>
        </div>
      </section>
      <section class="rounded-xl border border-slate-200 bg-white p-5">
        <h2 class="font-semibold">
          {{ $t('officer_dashboard.quick_actions') }}
        </h2>
        <div v-if="allowed.length" class="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <NuxtLink
            v-for="action in allowed"
            :key="action.label"
            :to="action.path"
            class="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 hover:border-indigo-300 hover:text-indigo-600"
          >
            <Icon :name="action.icon" size="18" />
            {{ $t(action.label) }}
          </NuxtLink>
        </div>
        <p v-else class="mt-3 text-sm text-slate-400">
          {{ $t('officer_dashboard.no_actions') }}
        </p>
        <p class="mt-3 text-xs text-slate-400">
          {{ $t('admin_dashboard.permissions_note') }}
        </p>
      </section>
    </div>
  </el-config-provider>
</template>
