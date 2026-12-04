<script setup lang="ts">
import { computed, inject, ref, watch, type ComputedRef } from 'vue';
import type { Organization, Task } from '@/packages/api/src';
import DialogModal from '@/packages/ui/src/DialogModal.vue';
import PrimaryButton from '@/packages/ui/src/Buttons/PrimaryButton.vue';
import SecondaryButton from '@/packages/ui/src/Buttons/SecondaryButton.vue';
import { formatHumanReadableDuration } from '@/packages/ui/src/utils/time';
import { canCreateTasks } from '@/utils/permissions';
import { useTasksStore } from '@/utils/useTasks';
import TaskFormFields, { type TaskFormValues } from './TaskFormFields.vue';
import TaskLinkDialog from './TaskLinkDialog.vue';

const props = defineProps<{ task: Task; readOnlyProject?: boolean }>();
const show = defineModel<boolean>('show', { default: false });
const organization = inject<ComputedRef<Organization>>('organization');
const { updateTask } = useTasksStore();
const saving = ref(false);
const managingLinks = ref(false);
const projectMode = computed(() =>
    !props.readOnlyProject && canCreateTasks() ? 'move' : 'readonly'
);
const progress = computed(() => {
    const { spent_time: spent, estimated_time: estimate } = props.task;
    const intervalFormat = organization?.value?.interval_format;
    const numberFormat = organization?.value?.number_format;
    const tracked = formatHumanReadableDuration(spent, intervalFormat, numberFormat);
    if (!estimate) return `${tracked} tracked`;
    const percentage = ((spent / estimate) * 100).toFixed(1);
    return `${percentage}% of ${formatHumanReadableDuration(estimate, intervalFormat, numberFormat)}`;
});

function valuesFromTask(): TaskFormValues {
    return {
        name: props.task.name,
        projectId: props.task.project_id,
        dates: { start_date: props.task.start_date ?? null, due_date: props.task.due_date ?? null },
        estimatedTime: props.task.estimated_time,
        categoryId: props.task.category_id ?? null,
        stage: props.task.stage ?? '',
        notes: props.task.markdown_notes ?? null,
        relationship: null,
    };
}

const form = ref(valuesFromTask());
const moving = computed(
    () => projectMode.value === 'move' && form.value.projectId !== props.task.project_id
);

watch(show, (open) => {
    if (open) form.value = valuesFromTask();
});

async function submit() {
    const { name, projectId, dates, notes, categoryId, stage, estimatedTime, relationship } =
        form.value;
    if (saving.value || (relationship && !relationship.related_task_id)) return;
    saving.value = true;
    try {
        const result = await updateTask(props.task.id, {
            name,
            ...dates,
            markdown_notes: notes,
            category_id: categoryId,
            stage: stage.trim() || null,
            estimated_time: estimatedTime,
            ...(moving.value && projectId ? { project_id: projectId } : {}),
            ...(relationship?.related_task_id
                ? {
                      relationship: {
                          related_task_id: relationship.related_task_id,
                          kind: relationship.kind,
                      },
                  }
                : {}),
        });
        if (result) show.value = false;
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <DialogModal closeable :show="show" @close="show = false" @submit="submit">
        <template #title>Update Task</template>
        <template #content>
            <TaskFormFields
                v-model="form"
                :project-mode="projectMode"
                :moving="moving"
                :task-id="task.id"
                :saving="saving"
                @submit="submit">
                <template #link-actions>
                    <button
                        type="button"
                        class="rounded-md px-2 py-1.5 text-xs text-text-secondary hover:bg-tertiary"
                        aria-haspopup="dialog"
                        @click="managingLinks = true">
                        Manage links
                    </button>
                </template>
            </TaskFormFields>
            <TaskLinkDialog v-if="managingLinks" v-model:show="managingLinks" :task="task" />
        </template>
        <template #footer>
            <span
                v-if="readOnlyProject"
                class="me-auto min-w-0 truncate self-center pr-2 text-xs text-text-secondary"
                :title="progress">
                {{ progress }}
            </span>
            <SecondaryButton @click="show = false">Cancel</SecondaryButton>
            <PrimaryButton
                class="ms-3"
                :class="{ 'opacity-25': saving }"
                :disabled="
                    saving || (form.relationship !== null && !form.relationship.related_task_id)
                "
                @click="submit">
                {{ moving ? 'Move Task' : 'Update Task' }}
            </PrimaryButton>
        </template>
    </DialogModal>
</template>
