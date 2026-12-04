<script lang="ts">
import type { TaskRelationshipKind } from '@/utils/useTaskRelationships';

export type TaskFormValues = {
    name: string;
    projectId: string | null;
    dates: { start_date: string | null; due_date: string | null };
    estimatedTime: number | null;
    categoryId: string | null;
    stage: string;
    notes: string | null;
    relationship: { related_task_id: string | null; kind: TaskRelationshipKind } | null;
};
</script>

<script setup lang="ts">
import { ref, useId } from 'vue';
import { useFocus } from '@vueuse/core';
import { ChevronDown } from '@lucide/vue';
import { FolderIcon, LinkIcon, XMarkIcon } from '@heroicons/vue/20/solid';
import { Button } from '@/packages/ui/src/Buttons';
import EstimatedTimeSection from '@/packages/ui/src/EstimatedTimeSection.vue';
import { Field, FieldGroup, FieldLabel } from '@/packages/ui/src/field';
import TextInput from '@/packages/ui/src/Input/TextInput.vue';
import TimeEntryNotesField from '@/packages/ui/src/TimeEntry/TimeEntryNotesField.vue';
import { isAllowedToPerformPremiumAction } from '@/utils/billing';
import { taskRelationshipKinds } from '@/utils/useTaskRelationships';
import ProjectDropdown from '@/Components/Common/Project/ProjectDropdown.vue';
import RelatedTaskPicker from './RelatedTaskPicker.vue';
import TaskCategoryField from './TaskCategoryField.vue';
import TaskDatesField from './TaskDatesField.vue';
import TaskStageField from './TaskStageField.vue';

const form = defineModel<TaskFormValues>({ required: true });
defineProps<{
    projectMode: 'create' | 'move' | 'readonly';
    moving?: boolean;
    taskId?: string;
    saving: boolean;
}>();
defineEmits<{ submit: [] }>();
const id = useId();
const taskNameInput = ref<HTMLInputElement | null>(null);
useFocus(taskNameInput, { initialValue: true });
</script>

<template>
    <FieldGroup>
        <Field>
            <FieldLabel :for="id + '-name'">Task name</FieldLabel>
            <TextInput
                :id="id + '-name'"
                ref="taskNameInput"
                v-model="form.name"
                type="text"
                placeholder="Task Name"
                class="block w-full"
                required
                autocomplete="off"
                @keydown.enter="$emit('submit')" />
        </Field>
        <Field>
            <FieldLabel :icon="FolderIcon" :for="id + '-project'">Project</FieldLabel>
            <ProjectDropdown
                v-model="form.projectId"
                :active-only="projectMode === 'move'"
                :allow-create="projectMode === 'create'">
                <template #trigger="{ selectedProjectName, selectedProjectColor }">
                    <Button
                        :id="id + '-project'"
                        type="button"
                        variant="input"
                        class="w-full justify-between disabled:opacity-100"
                        :disabled="projectMode === 'readonly'"
                        :aria-describedby="moving ? id + '-move-help' : undefined">
                        <span class="flex min-w-0 items-center gap-2">
                            <span
                                class="size-3 shrink-0 rounded-full"
                                :style="{ backgroundColor: selectedProjectColor }" />
                            <span class="truncate">{{ selectedProjectName }}</span>
                        </span>
                        <ChevronDown
                            v-if="projectMode !== 'readonly'"
                            class="size-4 shrink-0 text-icon-default"
                            aria-hidden="true" />
                    </Button>
                </template>
            </ProjectDropdown>
            <p v-if="moving" :id="id + '-move-help'" class="text-sm text-text-secondary">
                This also moves the task’s Calendar entries and history. The destination project’s
                billing rates apply.
            </p>
        </Field>
        <div class="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
            <TaskDatesField v-model="form.dates" />
            <EstimatedTimeSection
                v-if="isAllowedToPerformPremiumAction()"
                v-model="form.estimatedTime"
                @submit="$emit('submit')" />
        </div>
        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TaskCategoryField v-model="form.categoryId" />
            <TaskStageField v-model="form.stage" :project-id="form.projectId ?? ''" />
        </div>
        <div class="grid gap-2">
            <div class="flex items-center justify-between gap-2">
                <span
                    v-if="form.relationship"
                    class="inline-flex items-center gap-2 text-sm font-medium text-text-primary">
                    <LinkIcon class="size-4 text-icon-default" aria-hidden="true" /> Link task
                </span>
                <button
                    v-else
                    type="button"
                    class="inline-flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-text-secondary hover:bg-tertiary"
                    @click="form.relationship = { related_task_id: null, kind: 'fixes' }">
                    <LinkIcon class="size-4 text-icon-default" aria-hidden="true" /> Link task
                </button>
                <div class="flex items-center gap-2">
                    <slot name="link-actions" />
                    <button
                        v-if="form.relationship"
                        type="button"
                        aria-label="Remove task link"
                        class="rounded-md p-1.5 text-text-secondary hover:bg-tertiary"
                        @click="form.relationship = null">
                        <XMarkIcon class="size-4" aria-hidden="true" />
                    </button>
                </div>
            </div>
            <div v-if="form.relationship" class="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field>
                    <FieldLabel :for="id + '-kind'">Relationship</FieldLabel>
                    <select
                        :id="id + '-kind'"
                        v-model="form.relationship.kind"
                        class="h-9 w-full rounded-md border border-input-border bg-input-background px-3 text-sm text-text-primary shadow-sm focus-visible:ring-2 focus-visible:ring-ring">
                        <option
                            v-for="(item, key) in taskRelationshipKinds"
                            :key="key"
                            :value="key">
                            {{ item.label }}
                        </option>
                    </select>
                </Field>
                <RelatedTaskPicker
                    v-model="form.relationship.related_task_id"
                    :project-id="form.projectId ?? ''"
                    :excluded-ids="taskId ? [taskId] : undefined"
                    :disabled="saving" />
            </div>
        </div>
        <TimeEntryNotesField v-model="form.notes" label="Task notes" />
    </FieldGroup>
</template>
