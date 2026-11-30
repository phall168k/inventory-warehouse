<script setup lang="ts">
import { StockStatusEnum } from '~/constants/stock-status.enum';

interface IProps {
  status?: StockStatusEnum;
}

const props = withDefaults(defineProps<IProps>(), {
  status: StockStatusEnum.DRAFT,
});
</script>

<template>
  <el-tag
    :type="
      props.status === StockStatusEnum.DRAFT
        ? 'primary'
        : props.status === StockStatusEnum.POSTED
          ? 'success'
          : 'danger'
    "
    class="!rounded-lg"
  >
    {{ $t(`stock_status.${props.status}`) }}
  </el-tag>
</template>