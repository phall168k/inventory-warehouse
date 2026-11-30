<script setup lang="ts">
  import Table from '~/components/Table.vue'
  import { StockStatusEnum } from '~/constants/stock-status.enum';
  import type { TableHeader } from '~/types/crud'
  import { errorMessage } from '~/utils/crud'

  definePageMeta({ 
    title: 'stock_receipt.title', 
    permission: 'stock-receipt-read' 
  })
  const headers: TableHeader[] = [
    { 
      title: 'stock_receipt.document_number', 
      key: 'documentNumber', 
      filterOption: { 
        type: 'text', 
        label: 'stock_receipt.document_number' 
      } 
    },
    { 
      title: 'warehouse.title', 
      key: 'warehouse' 
    },
    { 
      title: 'stock_receipt.receipt_date', 
      key: 'receiptDate' 
    },
    { 
      title: 'stock_receipt.reference_no', 
      key: 'referenceNo' 
    },
    { 
      title: 'stock_receipt.total_quantity', 
      key: 'totalQuantity' 
    },
    { 
      title: 'product.status', 
      key: 'status' 
    },
    { 
      title: 'product.created_by', 
      key: 'createdBy' 
    },
    { 
      title: 'app.actions', 
      key: 'action' 
    },
  ];

  const tableRef = ref<{
    refresh: () => Promise<void>
  } | null>(null);

  const { can } = usePermission()
  const { t: $t } = useI18n()
  const appContext = getCurrentInstance()?.appContext
  let isConfirmingStatus = false

  const isUpdatingStatus = ref(false)

  const handlePostingCancel = async (id: string, status: StockStatusEnum) => {
    if (isUpdatingStatus.value || isConfirmingStatus) return

    const isPosting = status === StockStatusEnum.POSTED
    isConfirmingStatus = true
    try {
      await ElMessageBox.confirm(
        $t(isPosting ? 'stock_receipt.confirm_post' : 'stock_receipt.confirm_cancel'),
        $t(isPosting ? 'app.post' : 'app.cancel'),
        {
          confirmButtonText: $t(isPosting ? 'app.post' : 'app.cancel'),
          cancelButtonText: $t('app.close'),
          type: 'warning',
        },
        appContext,
      )
    } catch {
      return
    } finally {
      isConfirmingStatus = false
    }

    isUpdatingStatus.value = true
    try {
      await useApi('v1/admin/inventory/stock-receipts/stock-receipt-posting', {
        method: 'post',
        body: { id, status },
      })
      await tableRef.value?.refresh();
      useNotification($t(status === StockStatusEnum.POSTED ?'app.posting_success_message' : 'cancellation_success_message'));
    } catch (error: unknown) {
      useNotification(errorMessage(error), 'error')
    } finally {
      isUpdatingStatus.value = false
    }
  }
</script>

<template>
  <div v-loading="isUpdatingStatus" :aria-busy="isUpdatingStatus">
  <Table
    ref="tableRef" 
    :headers="headers" 
    :page-header="{ 
      title: 'stock_receipt.title', 
      description: 'stock_receipt.description' 
    }"
    crud-path="admin/inventory/stock-receipts" 
    module-name="stock-receipt" 
    :dialog-options="{ 
      fullscreen: true 
    }"
  >
    <template 
      #form="{ 
        formRef, 
        externalErrors 
      }"
    >
      <StockReceiptsForm 
        :form-ref="formRef" 
        :external-errors="externalErrors" 
      />
    </template>
    <template 
      #item.warehouse="{ item }"
    >
      {{ item.warehouse?.[$t('app.name_lang')] ?? '—' }}
    </template>
    <template 
      #item.createdBy="{ item }"
    >
      {{ item.createdBy?.[$t('app.name_lang')] ?? '—' }}
    </template>
     <template 
      #item.status="{ item }"
    >
      <Status :status="item.status"/>
    </template>
    <template #action-button="{ item }">
      <template
        v-if="item.status === StockStatusEnum.DRAFT && can('stock-receipt-posting')"
      >
        <el-dropdown-item 
          :disabled="isUpdatingStatus" 
          class="!text-blue-600" 
          @click="handlePostingCancel(item.id, StockStatusEnum.POSTED)"
        >
          <Icon 
            name="akar-icons:check-box"
            :size="18"
          /> &nbsp; {{ $t('app.post') }}
        </el-dropdown-item>
        <el-dropdown-item
          :disabled="isUpdatingStatus" 
          class="!text-orange-600" 
          @click="handlePostingCancel(item.id, StockStatusEnum.CANCELLED)"
        >
          <Icon 
            name="ci:circle-warning"
            :size="18"
          /> &nbsp; {{ $t('app.cancel') }}
        </el-dropdown-item>
      </template>
    </template>
  </Table>
  </div>
</template>
