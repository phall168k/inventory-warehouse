export const useDashboard = () => {
    const dashboard = shallowRef<IDashboardResponse | null>(null);

    const loading = ref<boolean>(false);
    const error = ref<string | null>(null);

    let requestVersion = 0;

    const getDashboard = async (query?: IDashboardQuery) => {
        const version = ++requestVersion;

        try {
            loading.value = true;
            error.value = null;

            const response = await useApi<IDashboardResponse>('v1/admin/dashboard/me', {
                method: 'GET',
                query,
            });

            if (version === requestVersion) {
                dashboard.value = response.payload;
            }
         } catch (err) {
            if (version === requestVersion) {
                dashboard.value = null;
                error.value = 'Failed to load dashboard';
                useNotification('Failed to load dashboard', 'error');
            }
        } finally {
            if (version === requestVersion) {
                loading.value = false;
            }
        }
    };

    return {
        dashboard,
        loading,
        error,
        getDashboard,
    };
}