import { useQuery } from '@tanstack/vue-query';
import { computed, toValue, type MaybeRefOrGetter } from 'vue';
import { api, type TimeEntry } from '@/packages/api/src';
import { getCurrentMembershipId, getCurrentOrganizationId } from '@/utils/useUser';

export function useActivityEntriesQuery(
    entityId: MaybeRefOrGetter<string | undefined>,
    open: MaybeRefOrGetter<boolean>,
    filterBy: 'task' | 'tag'
) {
    const queryKey = computed(
        () =>
            [
                'timeEntries',
                `${filterBy}-activity`,
                getCurrentOrganizationId(),
                getCurrentMembershipId(),
                toValue(entityId),
            ] as const
    );

    return useQuery({
        queryKey,
        enabled: computed(() => toValue(open) && queryKey.value.slice(2).every(Boolean)),
        queryFn: async ({ queryKey: [, , organizationId, memberId, id], signal }) => {
            if (!organizationId || !memberId || !id) throw new Error('Missing activity filter');
            const filter = filterBy === 'tag' ? { tag_ids: [id] } : { task_ids: [id] };
            const entries: TimeEntry[] = [];
            while (true) {
                const response = await api.getTimeEntries({
                    params: { organization: organizationId },
                    queries: {
                        ...filter,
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
