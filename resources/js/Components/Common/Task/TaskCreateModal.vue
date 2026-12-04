<script setup lang="ts">
import { ref, watch } from 'vue';
import DialogModal from '@/packages/ui/src/DialogModal.vue';
import PrimaryButton from '@/packages/ui/src/Buttons/PrimaryButton.vue';
import SecondaryButton from '@/packages/ui/src/Buttons/SecondaryButton.vue';
import { getLocalizedDayJs } from '@/packages/ui/src/utils/time';
import { useTasksStore } from '@/utils/useTasks';
import TaskFormFields, { type TaskFormValues } from './TaskFormFields.vue';

const props = defineProps<{ projectId: string }>();
const show = defineModel<boolean>('show', { default: false });
const { createTask } = useTasksStore();
const saving = ref(false);
const form = ref<TaskFormValues>({
    name: '',
    projectId: props.projectId,
    dates: { start_date: null, due_date: null },
    estimatedTime: null,
    categoryId: null,
    stage: '',
    notes: null,
    relationship: null,
});

watch(
    () => props.projectId,
    (value) => {
        form.value.projectId = value;
    }
);
watch(
    show,
    (open) => {
        if (!open) return;
        const today = getLocalizedDayJs().format('YYYY-MM-DD');
        Object.assign(form.value, {
            dates: { start_date: today, due_date: today },
            categoryId: null,
            stage: '',
            notes: null,
            relationship: null,
        });
    },
    { immediate: true }
);

async function submit() {
    const { name, projectId, dates, notes, categoryId, stage, estimatedTime, relationship } =
        form.value;
    if (saving.value || !projectId || (relationship && !relationship.related_task_id)) return;
    saving.value = true;
    try {
        const result = await createTask({
            name,
            project_id: projectId,
            ...dates,
            markdown_notes: notes,
            category_id: categoryId,
            stage: stage.trim() || null,
            estimated_time: estimatedTime,
            ...(relationship?.related_task_id
                ? {
                      relationship: {
                          related_task_id: relationship.related_task_id,
                          kind: relationship.kind,
                      },
                  }
                : {}),
        });
        if (result) {
            show.value = false;
            form.value.name = '';
        }
    } finally {
        saving.value = false;
    }
}
</script>

<template>
    <DialogModal closeable :show="show" @close="show = false" @submit="submit">
        <template #title>Create Task</template>
        <template #content>
            <TaskFormFields
                v-model="form"
                project-mode="create"
                :saving="saving"
                @submit="submit" />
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
                Create Task
            </PrimaryButton>
        </template>
    </DialogModal>
</template>
