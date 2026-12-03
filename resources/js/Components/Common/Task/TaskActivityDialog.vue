<script setup lang="ts">
import { computed, inject, type ComputedRef } from 'vue';
import { XMarkIcon } from '@heroicons/vue/20/solid';
import type { Organization, Task, TimeEntry } from '@/packages/api/src';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/packages/ui/src/dialog';
import { Button } from '@/packages/ui/src/Buttons';
import { formatHumanReadableDuration } from '@/packages/ui/src/utils/time';
import { useProjectsQuery } from '@/utils/useProjectsQuery';
import { useActivityEntriesQuery } from '@/utils/useActivityEntriesQuery';
import TaskActivityEntries from './TaskActivityEntries.vue';

const props = defineProps<{
    task?: Task;
    activity?: {
        projectName: string;
        projectColor: string;
        dateLabel: string;
        entries: TimeEntry[];
    };
}>();
const open = defineModel<boolean>('open', { required: true });
const organization = inject<ComputedRef<Organization>>('organization');
const { projects } = useProjectsQuery();
const project = computed(() => projects.value.find((item) => item.id === props.task?.project_id));
const { data, isPending, isError, refetch } = useActivityEntriesQuery(
    () => props.task?.id,
    open,
    'task'
);
const tracked = computed(() => {
    const seconds = (data.value ?? []).reduce((sum, entry) => sum + (entry.duration ?? 0), 0);
    return seconds > 0 && seconds < 60
        ? '<1 min'
        : formatHumanReadableDuration(
              seconds,
              organization?.value.interval_format,
              organization?.value.number_format
          );
});
</script>

<template>
    <Dialog v-model:open="open">
        <DialogContent
            class="fixed inset-y-0 right-0 my-0 md:my-0 xl:my-0 block h-dvh w-full max-w-xl overflow-y-auto rounded-none">
            <header class="border-b border-default-background-separator px-6 py-5">
                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-2 text-sm text-text-secondary">
                        <span
                            v-if="project || activity"
                            class="size-2.5 rounded-full"
                            :style="{
                                backgroundColor: activity?.projectColor ?? project?.color,
                            }" />
                        {{ activity?.projectName ?? project?.name ?? 'Project' }}
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        :aria-label="activity ? 'Close activity' : 'Close task details'"
                        @click="open = false">
                        <XMarkIcon class="size-5" />
                    </Button>
                </div>
                <DialogTitle class="mt-2 text-xl font-semibold text-text-primary">{{
                    activity ? 'Activity' : task?.name
                }}</DialogTitle>
                <DialogDescription class="mt-3 flex items-center gap-3 text-xs text-text-secondary">
                    <span
                        v-if="task"
                        class="rounded-md bg-secondary px-2 py-1 font-medium"
                        :class="{ 'text-green-600': task.is_done }"
                        >{{
                            task.is_canceled ? 'Canceled' : task.is_done ? 'Done' : 'Active'
                        }}</span
                    >
                    <span v-if="activity">{{ activity.dateLabel }}</span>
                    <span v-if="data">{{ tracked }} tracked</span>
                </DialogDescription>
            </header>
            <TaskActivityEntries
                class="px-6 py-5"
                :entries="activity?.entries ?? data"
                :notes="task?.markdown_notes"
                :calendar-day="Boolean(activity)"
                :pending="!activity && isPending"
                :error="!activity && isError"
                @retry="refetch()" />
        </DialogContent>
    </Dialog>
</template>
