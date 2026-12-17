<script setup lang="ts">
  import Table from '~/components/Table.vue'
  import UserForm from '~/components/users/Form.vue'
  import type { TableHeader } from '~/types/crud'
  import { ElMessage } from 'element-plus'
  import { errorMessage } from '~/utils/crud'

  definePageMeta({ 
    title: 'user.title',
    permission: 'user-read',
  });

  const headers: TableHeader[] = [
    { 
      title: 'user.name_en', 
      key: 'nameEn', 
      filterOption: { 
        type: 'text', 
        label: 'user.name_en' 
      } 
    },
    { 
      title: 'user.name_kh', 
      key: 'nameKh', 
      filterOption: { 
        type: 'text', 
        label: 'user.name_kh' 
      } 
    },
    { 
      title: 'user.username', 
      key: 'username', 
      filterOption: { 
        type: 'text', 
        label: 'user.username' 
      } 
    },
    { 
      title: 'user.email', 
      key: 'email', 
      filterOption: { 
        type: 'text', 
        label: 'user.email' 
      } 
    },
    { 
      title: 'user.status', 
      key: 'isActive', 
      filterOption: { 
        type: 'boolean', 
        label: 'user.status' 
      } 
    },
    { 
      title: 'app.actions', 
      key: 'action' 
    },
  ];

  const auth = useAuth();

  const { t } = useI18n()
  const isDialogOpened = ref(false)
  const user = ref<IUserResponse | null>(null)
  const saving = ref(false)
  const formError = ref('')
  const passwords = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
  const isOwnUser = computed(() => user.value?.id === auth.user.value?.id)
  const clearForm = () => {
    passwords.oldPassword = ''
    passwords.newPassword = ''
    passwords.confirmPassword = ''
    formError.value = ''
  }
  const handleOpenDialog = (selectedUser: IUserResponse) => {
    clearForm()
    user.value = selectedUser
    isDialogOpened.value = true
  }
  const resetPassword = async (): Promise<void> => {
    if (saving.value || !user.value?.id) return;

    formError.value = '';

    // Validate old password
    if (isOwnUser.value && !passwords.oldPassword) {
      formError.value = t('change_password.old_required');
      return;
    }

    // Validate password length
    if (
      passwords.newPassword.length < 3 ||
      passwords.newPassword.length > 128
    ) {
      formError.value = t('change_password.length');
      return;
    }

    // Prevent using the current password
    if (
      isOwnUser.value &&
      passwords.newPassword === passwords.oldPassword
    ) {
      formError.value = t('change_password.different');
      return;
    }

    // Validate password confirmation
    if (passwords.newPassword !== passwords.confirmPassword) {
      formError.value = t('change_password.mismatch');
      return;
    }

    saving.value = true;

    try {
      const id = user.value.id;

      await useApi(
        `v1/admin/system/users/reset-password/${encodeURIComponent(id)}`,
        {
          method: 'POST',
          body: {
            id,
            newPassword: passwords.newPassword,
            ...(isOwnUser.value
              ? { oldPassword: passwords.oldPassword }
              : {}),
          },
        },
      );

      isDialogOpened.value = false;

      clearForm();

      ElMessage.success(t('change_password.success'));
    } catch (error) {
      formError.value = errorMessage(error);
    } finally {
      saving.value = false;
    }
  };

</script>

<template>
  <Table 
    :headers="headers" 
    :page-header="{ 
      title: 'user.title', 
      description: 'user.description' 
    }" 
    crud-path="admin/system/users"
    :dialog-options="{
      fullscreen: true,
    }"
  >
    <template 
      #form="{ 
        formRef, 
        externalErrors 
      }"
    >
      <UserForm 
        :form-ref="formRef" 
        :external-errors="externalErrors" 
      />
    </template>
    <template #item.isActive="{ item }">
      <div>
        <el-switch
          v-model="item.isActive"
          size="default"
        />
      </div>
    </template>
    <template 
      v-if="auth.auth.value?.user.isSuperUser"
      #action-button="{ item }"
    >
      <el-dropdown-item
        @click="handleOpenDialog(item)"
      >
        <Icon 
          name="hugeicons:lock-password"
          :size="18"
        /> &nbsp; {{ $t('app.reset_password') }}
      </el-dropdown-item>
    </template>
  </Table>
  <el-dialog
    v-model="isDialogOpened"
    :title="`${$t('app.reset_password')} — ${user?.username ?? ''}`"
    width="440px"
    style="max-width: 90vw"
    :close-on-click-modal="!saving"
    :close-on-press-escape="!saving"
    :show-close="!saving"
    @closed="clearForm"
  >
    <el-form
      label-position="top"
      @submit.prevent="resetPassword"
    >
      <!-- Error Message -->
      <el-alert
        v-if="formError"
        :title="formError"
        type="error"
        :closable="false"
        class="mb-4"
        show-icon
      />

      <!-- Old Password -->
      <el-form-item
        v-if="isOwnUser"
        :label="$t('change_password.old')"
        required
      >
        <el-input
          v-model="passwords.oldPassword"
          type="password"
          autocomplete="current-password"
          :disabled="saving"
          show-password
        />
      </el-form-item>

      <!-- New Password -->
      <el-form-item
        :label="$t('change_password.new')"
        required
      >
        <el-input
          v-model="passwords.newPassword"
          type="password"
          autocomplete="new-password"
          :maxlength="128"
          :disabled="saving"
          show-password
        />
      </el-form-item>

      <!-- Confirm Password -->
      <el-form-item
        :label="$t('change_password.confirm')"
        required
      >
        <el-input
          v-model="passwords.confirmPassword"
          type="password"
          autocomplete="new-password"
          :maxlength="128"
          :disabled="saving"
          show-password
        />
      </el-form-item>

      <!-- Form Actions -->
      <div class="flex justify-end gap-2">
        <el-button
          :disabled="saving"
          @click="isDialogOpened = false"
        >
          {{ $t('change_password.cancel') }}
        </el-button>

        <el-button
          type="primary"
          native-type="submit"
          :loading="saving"
          :disabled="saving"
        >
          {{ $t('app.reset_password') }}
        </el-button>
      </div>
    </el-form>
  </el-dialog>
</template>
