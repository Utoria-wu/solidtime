<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Task } from '@/packages/api/src';
import DialogModal from '@/packages/ui/src/DialogModal.vue';
import PrimaryButton from '@/packages/ui/src/Buttons/PrimaryButton.vue';
import SecondaryButton from '@/packages/ui/src/Buttons/SecondaryButton.vue';
import { canCreateTasks } from '@/utils/permissions';
import { useTasksStore } from '@/utils/useTasks';
import TaskFormFields, { type TaskFormValues } from './TaskFormFields.vue';
import TaskLinkDialog from './TaskLinkDialog.vue';

const props = defineProps<{ task: Task; readOnlyProject?: boolean; openLinkField?: boolean }>();
const show = defineModel<boolean>('show', { default: false });
const { updateTask } = useTasksStore();
const saving = ref(false);
const managingLinks = ref(false);
const projectMode = computed(() =>
    !props.readOnlyProject && canCreateTasks() ? 'move' : 'readonly'
);

function valuesFromTask(): TaskFormValues {
    return {
        name: props.task.name,
        projectId: props.task.project_id,
        dates: { start_date: props.task.start_date ?? null, due_date: props.task.due_date ?? null },
        estimatedTime: props.task.estimated_time,
        categoryId: props.task.category_id ?? null,
        stage: props.task.stage ?? '',
        notes: props.task.markdown_notes ?? null,
        relationship: props.openLinkField ? { related_task_id: null, kind: 'fixes' } : null,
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
