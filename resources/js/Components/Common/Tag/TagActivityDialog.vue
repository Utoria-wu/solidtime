<script setup lang="ts">
import { computed, inject, ref, watch, type ComputedRef } from 'vue';
import {
    CheckCircleIcon,
    ChevronRightIcon,
    TagIcon,
    XCircleIcon,
    XMarkIcon,
} from '@heroicons/vue/20/solid';
import type { Organization, Tag, Task, TimeEntry } from '@/packages/api/src';
import { Button } from '@/packages/ui/src/Buttons';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/packages/ui/src/dialog';
import LoadingSpinner from '@/packages/ui/src/LoadingSpinner.vue';
import TimeEntryEditModal from '@/packages/ui/src/TimeEntry/TimeEntryEditModal.vue';
import { formatDate } from '@/packages/ui/src/utils/time';
import TaskActivityEntries from '@/Components/Common/Task/TaskActivityEntries.vue';
import { isAllowedToPerformPremiumAction } from '@/utils/billing';
import { getOrganizationCurrencyString } from '@/utils/money';
import { canCreateProjects } from '@/utils/permissions';
import { useActivityEntriesQuery } from '@/utils/useActivityEntriesQuery';
import { useClientsStore } from '@/utils/useClients';
import { useClientsQuery } from '@/utils/useClientsQuery';
import { useProjectsStore } from '@/utils/useProjects';
import { useProjectsQuery } from '@/utils/useProjectsQuery';
import { useTagsStore } from '@/utils/useTags';
import { useTagsQuery } from '@/utils/useTagsQuery';
import { useTasksQuery } from '@/utils/useTasksQuery';
import { useTimeEntriesMutations } from '@/utils/useTimeEntriesMutations';

const props = defineProps<{ tag: Tag }>();
const open = defineModel<boolean>('open', { required: true });
const organization = inject<ComputedRef<Organization>>('organization');
const projectQuery = useProjectsQuery();
const taskQuery = useTasksQuery();
const { clients } = useClientsQuery();
const { tags } = useTagsQuery();
const { createClient } = useClientsStore();
const { createProject } = useProjectsStore();
const { createTag } = useTagsStore();
const { updateTimeEntry } = useTimeEntriesMutations();
const editingEntry = ref<TimeEntry | null>(null);
const editorOpen = ref(false);
const activeTaskId = ref<string>();
watch([open, () => props.tag.id], () => {
    activeTaskId.value = undefined;
    editorOpen.value = false;
    editingEntry.value = null;
});

const groups = computed(() => {
    const matchingProjects = projectQuery.projects.value.filter((project) =>
        project.tag_ids?.includes(props.tag.id)
    );
    const tasksByProject = new Map(matchingProjects.map((project) => [project.id, [] as Task[]]));
    for (const task of taskQuery.tasks.value) {
        tasksByProject.get(task.project_id)?.push(task);
    }
    return matchingProjects
        .map((project) => ({ project, tasks: tasksByProject.get(project.id) ?? [] }))
        .filter((group) => group.tasks.length > 0)
        .sort((left, right) => left.project.name.localeCompare(right.project.name));
});
const taskCount = computed(() => groups.value.reduce((sum, group) => sum + group.tasks.length, 0));
const tasksPending = computed(() => projectQuery.isPending.value || taskQuery.isPending.value);
const tasksFailed = computed(() => projectQuery.isError.value || taskQuery.isError.value);
const activity = useActivityEntriesQuery(activeTaskId, open, 'task');
const {
    data: tagEntries,
    isPending: entriesPending,
    isError: entriesFailed,
    refetch: retryEntries,
} = useActivityEntriesQuery(() => props.tag.id, open, 'tag');
const entryCount = computed(() => tagEntries.value?.length ?? 0);
const projectNames = computed(
    () => new Map(projectQuery.projects.value.map((project) => [project.id, project.name]))
);
const summary = computed(() => {
    const counts = [];
    if (entryCount.value > 0) {
        counts.push(
            `${entryCount.value} ${entryCount.value === 1 ? 'time entry' : 'time entries'}`
        );
    }
    if (taskCount.value > 0) {
        counts.push(
            `${taskCount.value} ${taskCount.value === 1 ? 'task' : 'tasks'}`,
            `${groups.value.length} ${groups.value.length === 1 ? 'project' : 'projects'}`
        );
    }
    return counts.join(' · ');
});

function retry() {
    if (projectQuery.isError.value) void projectQuery.refetch();
    if (taskQuery.isError.value) void taskQuery.refetch();
}

function toggleTask(taskId: string) {
    activeTaskId.value = activeTaskId.value === taskId ? undefined : taskId;
}

function editEntry(entry: TimeEntry) {
    editingEntry.value = entry;
    editorOpen.value = true;
}

async function saveEntry(entry: TimeEntry) {
    await updateTimeEntry(entry);
}
</script>

<template>
    <Dialog v-model:open="open">
        <DialogContent
            class="fixed inset-y-0 right-0 my-0 md:my-0 xl:my-0 block h-dvh w-full max-w-xl overflow-y-auto rounded-none">
            <header class="border-b border-default-background-separator px-6 py-5">
                <div class="flex items-center justify-between gap-3">
                    <div class="flex min-w-0 items-center gap-2 text-sm text-text-secondary">
                        <TagIcon class="size-4 shrink-0 text-icon-default" aria-hidden="true" />
                        <span class="break-words">{{ tag.name }}</span>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon"
                        aria-label="Close activity"
                        @click="open = false">
                        <XMarkIcon class="size-5" />
                    </Button>
                </div>
                <DialogTitle class="mt-2 text-xl font-semibold text-text-primary">
                    Activity
                </DialogTitle>
                <DialogDescription
                    :class="summary ? 'mt-2 text-xs text-text-secondary' : 'sr-only'">
                    {{ summary || 'Activity for ' + tag.name }}
                </DialogDescription>
            </header>

            <div v-if="entryCount || entriesPending || entriesFailed" class="px-6 py-4">
                <h3 class="text-sm font-semibold">Tagged time entries</h3>
                <TaskActivityEntries
                    compact
                    allow-edit
                    :entries="tagEntries"
                    :pending="entriesPending"
                    :error="entriesFailed"
                    @retry="retryEntries()"
                    @edit="editEntry">
                    <template #entry-context="{ entry }">
                        <span v-if="entry.project_id && projectNames.has(entry.project_id)">
                            · {{ projectNames.get(entry.project_id) }}
                        </span>
                    </template>
                </TaskActivityEntries>
            </div>

            <div v-if="tasksFailed" class="px-6 py-5 text-sm text-text-secondary" role="alert">
                Could not load tasks for this tag.
                <Button variant="ghost" size="sm" @click="retry">Retry</Button>
            </div>
            <div v-else-if="tasksPending" class="flex justify-center py-8">
                <LoadingSpinner />
            </div>
            <div
                v-else-if="groups.length"
                class="divide-y divide-default-background-separator px-6">
                <h3 v-if="entryCount" class="pb-3 pt-4 text-sm font-semibold">Tasks</h3>
                <details
                    v-for="{ project, tasks } in groups"
                    :key="project.id"
                    open
                    class="group/project py-3">
                    <summary
                        class="flex cursor-pointer list-none items-center gap-2 rounded py-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                        <ChevronRightIcon
                            class="size-4 shrink-0 text-icon-default group-open/project:rotate-90"
                            aria-hidden="true" />
                        <span
                            class="size-2 shrink-0 rounded-full"
                            :style="{ backgroundColor: project.color }"
                            aria-hidden="true" />
                        <span class="min-w-0 flex-1 break-words">{{ project.name }}</span>
                        <span class="shrink-0 text-xs font-normal text-text-secondary">
                            {{ tasks.length }} {{ tasks.length === 1 ? 'task' : 'tasks' }}
                        </span>
                    </summary>
                    <div v-for="task in tasks" :key="task.id" class="ml-4">
                        <button
                            type="button"
                            class="flex w-full items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring"
                            :class="{ 'bg-secondary': activeTaskId === task.id }"
                            :aria-expanded="activeTaskId === task.id"
                            :aria-controls="
                                activeTaskId === task.id
                                    ? 'tag-task-activity-' + task.id
                                    : undefined
                            "
                            @click="toggleTask(task.id)">
                            <XCircleIcon
                                v-if="task.is_canceled"
                                class="size-4 shrink-0 text-icon-default"
                                aria-hidden="true" />
                            <CheckCircleIcon
                                v-else-if="task.is_done"
                                class="size-4 shrink-0 text-green-600"
                                aria-hidden="true" />
                            <span
                                v-else
                                class="size-3.5 shrink-0 rounded-full border border-border-tertiary"
                                aria-hidden="true" />
                            <span class="min-w-0 flex-1 break-words">{{ task.name }}</span>
                            <span class="shrink-0 text-xs text-text-secondary">
                                {{
                                    task.is_canceled
                                        ? 'Canceled'
                                        : task.is_done
                                          ? 'Done'
                                          : task.due_date
                                            ? formatDate(task.due_date, organization?.date_format)
                                            : '—'
                                }}
                            </span>
                            <ChevronRightIcon
                                class="size-4 shrink-0 text-icon-default"
                                :class="{ 'rotate-90': activeTaskId === task.id }"
                                aria-hidden="true" />
                        </button>
                        <TaskActivityEntries
                            v-if="activeTaskId === task.id"
                            :id="'tag-task-activity-' + task.id"
                            class="ml-6 pl-2 pr-3 pb-3"
                            compact
                            allow-edit
                            :entries="activity.data.value"
                            :pending="activity.isPending.value"
                            :error="activity.isError.value"
                            :notes="task.markdown_notes"
                            @retry="activity.refetch()"
                            @edit="editEntry" />
                    </div>
                </details>
            </div>
            <p
                v-else-if="!entryCount && !entriesPending && !entriesFailed"
                class="px-6 py-5 text-sm text-text-secondary">
                No tasks or time entries for this tag.
            </p>
            <TimeEntryEditModal
                v-model:show="editorOpen"
                :time-entry="editingEntry"
                :update-time-entry="saveEntry"
                :enable-estimated-time="isAllowedToPerformPremiumAction()"
                :create-client="createClient"
                :create-project="createProject"
                :create-tag="createTag"
                :tags="tags"
                :projects="projectQuery.projects.value"
                :tasks="taskQuery.tasks.value"
                :clients="clients"
                :currency="getOrganizationCurrencyString()"
                :can-create-project="canCreateProjects()"
                :organization-billable-rate="organization?.billable_rate ?? null" />
        </DialogContent>
    </Dialog>
</template>
