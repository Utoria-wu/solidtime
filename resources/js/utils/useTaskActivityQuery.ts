import { useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api, type TimeEntry } from '@/packages/api/src';
import { getCurrentMembershipId, getCurrentOrganizationId } from '@/utils/useUser';

export function useTaskActivityQuery(
    taskId: MaybeRefOrGetter<string | undefined>,
    open: MaybeRefOrGetter<boolean>
) {
    const queryKey = computed(
        () =>
            [
                'timeEntries',
                'task-activity',
                getCurrentOrganizationId(),
                getCurrentMembershipId(),
                toValue(taskId),
            ] as const
    );

    return useQuery({
        queryKey,
        enabled: computed(() => toValue(open) && queryKey.value.slice(2).every(Boolean)),
        queryFn: async ({ queryKey: [, , organizationId, memberId, id], signal }) => {
            if (!organizationId || !memberId || !id) throw new Error('No task or membership');
            const entries: TimeEntry[] = [];
            while (true) {
                const response = await api.getTimeEntries({
                    params: { organization: organizationId },
                    queries: {
                        task_ids: [id],
                        member_id: memberId,
                        offset: entries.length || undefined,
                    },
                    signal,
                });
                entries.push(...response.data);
                if (!response.data.length || entries.length >= response.meta.total) return entries;
            }
        },
    });
}
