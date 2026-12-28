<script setup lang="ts">
import { useInterfaceLanguage } from '@/utils/useInterfaceLanguage';
import { useBillableRatesLock } from '@/packages/ui/src/utils/useBillableRatesLock';
import TagBadge from '@/packages/ui/src/Tag/TagBadge.vue';
import { useTagsQuery } from '@/utils/useTagsQuery';
import ProjectMoreOptionsDropdown from '@/Components/Common/Project/ProjectMoreOptionsDropdown.vue';
import ProjectTaskProgress from '@/Components/Common/Project/ProjectTaskProgress.vue';
import type { Project } from '@/packages/api/src';
import { computed, ref, inject, type ComputedRef } from 'vue';
import { CheckCircleIcon, ArchiveBoxIcon } from '@heroicons/vue/24/outline';
import {
    PencilSquareIcon,
    ArchiveBoxIcon as ArchiveBoxIconSolid,
    TrashIcon,
    GlobeAltIcon,
    LockClosedIcon,
} from '@heroicons/vue/20/solid';
import { useClientsQuery } from '@/utils/useClientsQuery';
import { useTasksQuery } from '@/utils/useTasksQuery';
import { useProjectsStore } from '@/utils/useProjects';
import TableRow from '@/Components/TableRow.vue';
import ProjectEditModal from '@/Components/Common/Project/ProjectEditModal.vue';
import { Button } from '@/packages/ui/src/Buttons';
import {
    AlertDialog,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/Components/ui/alert-dialog';
import UpgradeLockedBadge from '@/packages/ui/src/UpgradeLockedBadge.vue';
import { formatCents } from '@/packages/ui/src/utils/money';
import { getOrganizationCurrencyString } from '@/utils/money';
import EstimatedTimeProgress from '@/packages/ui/src/EstimatedTimeProgress.vue';
import UpgradeBadge from '@/packages/ui/src/UpgradeBadge.vue';
import {
    formatDateLocalized,
    formatHumanReadableDuration,
} from '../../../packages/ui/src/utils/time';
import { isAllowedToPerformPremiumAction } from '@/utils/billing';
import { canUpdateProjects, canDeleteProjects } from '@/utils/permissions';
import type { Organization } from '@/packages/api/src';
import {
    ContextMenu,
    ContextMenuContent,
    ContextMenuItem,
    ContextMenuSeparator,
    ContextMenuTrigger,
} from '@/packages/ui/src';

const { clients } = useClientsQuery();
const { tags } = useTagsQuery();
const { tasks, isPending: isTasksPending, isError: isTasksError } = useTasksQuery();

const props = defineProps<{
    project: Project;
    showBillableRate: boolean;
}>();

const projectTags = computed(() =>
    tags.value.filter((tag) => props.project.tag_ids?.includes(tag.id))
);

const client = computed(() => {
    return clients.value.find((client) => client.id === props.project.client_id);
});

const projectTasks = computed(() => {
    return tasks.value.filter((task) => task.project_id === props.project.id);
});

const showDeleteDialog = ref(false);
const deleting = ref(false);

function requestDelete() {
    if (!deleting.value) showDeleteDialog.value = true;
}

async function confirmDelete() {
    if (!showDeleteDialog.value || deleting.value || !canDeleteProjects()) return;
    showDeleteDialog.value = false;
    deleting.value = true;
    try {
        await useProjectsStore().deleteProject(props.project.id);
    } catch {
        // The projects store already displays the server's error notification.
    } finally {
        deleting.value = false;
    }
}

function archiveProject() {
    useProjectsStore().updateProject(props.project.id, {
        ...props.project,
        is_archived: !props.project.is_archived,
    });
}

const organization = inject<ComputedRef<Organization>>('organization');

const billableRateInfo = computed(() => {
    if (props.project.is_billable) {
        if (props.project.billable_rate) {
            return formatCents(
                props.project.billable_rate,
                getOrganizationCurrencyString(),
                organization?.value?.currency_format,
                organization?.value?.currency_symbol,
                organization?.value?.number_format
            );
        } else {
            return 'Default Rate';
        }
    }
    return null;
});

const showEditProjectModal = ref(false);

const { locked: billableRatesLocked } = useBillableRatesLock();
const { t } = useInterfaceLanguage();
</script>

<template>
    <ProjectEditModal
        v-model:show="showEditProjectModal"
        :original-project="project"></ProjectEditModal>
    <AlertDialog v-model:open="showDeleteDialog">
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{ t('Permanently delete project?') }}</AlertDialogTitle>
                <AlertDialogDescription class="text-text-secondary">
                    <strong class="mb-2 block text-text-primary [overflow-wrap:anywhere]">{{
                        project.name
                    }}</strong>
                    {{
                        t(
                            'This removes the project, its memberships and tag links. This cannot be undone.'
                        )
                    }}
                    <span class="mt-2 block">
                        {{ t('Projects with tasks or time entries cannot be deleted.') }}
                    </span>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
                <AlertDialogCancel
                    class="border-zinc-300 bg-zinc-100 text-zinc-800 hover:bg-zinc-200 focus-visible:ring-zinc-500 focus-visible:ring-offset-2 focus-visible:ring-offset-default-background dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700 dark:focus-visible:ring-zinc-400">
                    {{ t('Cancel') }}
                </AlertDialogCancel>
                <Button
                    type="button"
                    variant="destructive"
                    class="bg-red-600 text-white hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-600 focus-visible:ring-offset-2 focus-visible:ring-offset-default-background dark:bg-red-600 dark:hover:bg-red-700 dark:focus-visible:ring-red-400"
                    :disabled="deleting"
                    @click="confirmDelete">
                    {{ t('Delete permanently') }}
                </Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
    <ContextMenu>
        <ContextMenuTrigger as-child>
            <TableRow :href="route('projects.show', { project: project.id })">
                <div
                    class="whitespace-nowrap min-w-0 flex items-center space-x-5 py-4 pr-3 text-sm font-medium text-text-primary pl-2 sm:pl-4 lg:pl-6">
                    <div
                        :style="{
                            backgroundColor: project.color,
                            boxShadow: `var(--tw-ring-inset) 0 0 0 calc(4px + var(--tw-ring-offset-width)) ${project.color}30`,
                        }"
                        class="w-3 h-3 ml-1 shrink-0 rounded-full"></div>
                    <span class="truncate" :title="project.name">
                        {{ project.name }}
                    </span>
                </div>
                <div data-testid="project_tags" class="flex min-w-0 items-center gap-1 px-3">
                    <TagBadge
                        v-for="tag in projectTags.slice(0, 2)"
                        :key="tag.id"
                        :name="tag.name"
                        :title="tag.name"
                        :show-icon="false"
                        class="min-w-0 max-w-24 px-1.5 py-0.5 text-text-secondary [&>span]:min-w-0 [&>span]:truncate" />
                    <TagBadge
                        v-if="projectTags.length > 2"
                        :name="'+' + (projectTags.length - 2)"
                        :title="
                            projectTags
                                .slice(2)
                                .map((tag) => tag.name)
                                .join(', ')
                        "
                        :show-icon="false"
                        class="shrink-0 px-1.5 py-0.5 text-text-secondary" />
                    <span v-if="!projectTags.length" class="text-sm text-text-tertiary">—</span>
                </div>
                <div
                    class="flex items-center whitespace-nowrap px-3 text-sm tabular-nums text-text-secondary">
                    {{
                        project.created_at
                            ? formatDateLocalized(project.created_at, organization?.date_format)
                            : '—'
                    }}
                </div>
                <div
                    data-testid="project_tasks"
                    class="whitespace-nowrap min-w-0 min-h-[60px] px-3 py-4 flex items-center text-sm text-text-primary">
                    <ProjectTaskProgress
                        :tasks="projectTasks"
                        :is-loading="isTasksPending"
                        :is-error="isTasksError" />
                </div>
                <div
                    class="whitespace-nowrap min-w-0 px-3 py-4 flex items-center text-sm text-text-primary">
                    <div v-if="project.client_id" class="max-w-48 truncate" :title="client?.name">
                        {{ client?.name }}
                    </div>
                    <div v-else class="text-text-tertiary">{{ t('No client') }}</div>
                </div>
                <div
                    class="whitespace-nowrap px-3 py-4 flex items-center text-sm text-text-primary">
                    <div v-if="project.spent_time">
                        {{
                            formatHumanReadableDuration(
                                project.spent_time,
                                organization?.interval_format,
                                organization?.number_format
                            )
                        }}
                    </div>
                    <div v-else class="text-text-tertiary">--</div>
                </div>
                <div class="whitespace-nowrap px-3 flex items-center text-sm text-text-primary">
                    <UpgradeBadge
                        v-if="!isAllowedToPerformPremiumAction()"
                        feature="estimates"></UpgradeBadge>
                    <EstimatedTimeProgress
                        v-else-if="project.estimated_time"
                        :estimated="project.estimated_time"
                        :current="project.spent_time"></EstimatedTimeProgress>
                    <span v-else class="text-text-tertiary"> -- </span>
                </div>
                <div
                    v-if="showBillableRate"
                    class="whitespace-nowrap px-3 flex items-center text-sm text-text-primary">
                    <UpgradeLockedBadge v-if="billableRatesLocked" />
                    <span v-else-if="billableRateInfo">{{ billableRateInfo }}</span>
                    <span v-else class="text-text-tertiary">--</span>
                </div>
                <div
                    class="whitespace-nowrap px-3 py-4 text-sm text-text-primary flex space-x-1.5 items-center font-medium">
                    <template v-if="project.is_archived">
                        <ArchiveBoxIcon class="w-4 text-icon-default"></ArchiveBoxIcon>
                        <span>{{ t('Archived') }}</span>
                    </template>
                    <template v-else>
                        <CheckCircleIcon class="w-4 text-icon-default"></CheckCircleIcon>
                        <span>{{ t('Active') }}</span>
                    </template>
                </div>
                <div
                    class="whitespace-nowrap px-3 py-4 text-sm text-text-primary flex space-x-1.5 items-center font-medium">
                    <template v-if="project.is_public">
                        <GlobeAltIcon class="w-4 text-icon-default"></GlobeAltIcon>
                        <span>{{ t('Public') }}</span>
                    </template>
                    <template v-else>
                        <LockClosedIcon class="w-4 text-icon-default"></LockClosedIcon>
                        <span>{{ t('Private') }}</span>
                    </template>
                </div>
                <div
                    class="relative whitespace-nowrap flex items-center pl-3 text-right text-sm font-medium pr-2 sm:pr-4 lg:pr-6">
                    <ProjectMoreOptionsDropdown
                        :project="project"
                        @edit="showEditProjectModal = true"
                        @archive="archiveProject"
                        @delete="requestDelete"></ProjectMoreOptionsDropdown>
                </div>
            </TableRow>
        </ContextMenuTrigger>
        <ContextMenuContent class="min-w-[160px]">
            <ContextMenuItem
                v-if="canUpdateProjects()"
                class="space-x-3"
                @select="showEditProjectModal = true">
                <PencilSquareIcon class="w-4 h-4 text-icon-default" />
                <span>Edit</span>
            </ContextMenuItem>
            <ContextMenuItem
                v-if="canUpdateProjects()"
                class="space-x-3"
                @select="archiveProject()">
                <ArchiveBoxIconSolid class="w-4 h-4 text-icon-default" />
                <span>{{ project.is_archived ? 'Unarchive' : 'Archive' }}</span>
            </ContextMenuItem>
            <ContextMenuSeparator v-if="canDeleteProjects()" />
            <ContextMenuItem
                v-if="canDeleteProjects()"
                class="space-x-3 text-destructive"
                @select="requestDelete">
                <TrashIcon class="w-4 h-4 text-icon-default" />
                <span>Delete</span>
            </ContextMenuItem>
        </ContextMenuContent>
    </ContextMenu>
</template>

<style scoped></style>
