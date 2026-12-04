<script setup lang="ts">
import { computed, inject, ref, type ComputedRef } from 'vue';
import { LinkIcon, PencilSquareIcon } from '@heroicons/vue/20/solid';
import type { Organization, Task } from '@/packages/api/src';
import { Button } from '@/packages/ui/src/Buttons';
import EstimatedTimeProgress from '@/packages/ui/src/EstimatedTimeProgress.vue';
import { formatHumanReadableDuration } from '@/packages/ui/src/utils/time';
import TaskEditModal from '@/Components/Common/Task/TaskEditModal.vue';
import { canUpdateAllTasks, canUpdateTasks } from '@/utils/permissions';
import { useTaskCategories } from '@/utils/useTaskHistory';

const props = defineProps<{ task: Task }>();
const organization = inject<ComputedRef<Organization>>('organization');
const { categories } = useTaskCategories();
const category = computed(() => categories.value.find(({ id }) => id === props.task.category_id));
const canEdit = computed(() => canUpdateTasks() || canUpdateAllTasks());
const editing = ref(false);
const openLinkField = ref(false);
const tracked = computed(() =>
    formatHumanReadableDuration(
        props.task.spent_time,
        organization?.value.interval_format,
        organization?.value.number_format
    )
);

function openEditor(link = false) {
    openLinkField.value = link;
    editing.value = true;
}
</script>

<template>
    <section aria-label="Linked task" class="border-y border-default-background-separator py-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
            <h3 class="min-w-0 break-words font-medium text-text-primary">{{ task.name }}</h3>
            <div v-if="canEdit" class="flex flex-wrap items-center gap-1">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-haspopup="dialog"
                    @click="openEditor()">
                    <PencilSquareIcon aria-hidden="true" /> Edit task
                </Button>
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-haspopup="dialog"
                    @click="openEditor(true)">
                    <LinkIcon aria-hidden="true" /> Link task
                </Button>
            </div>
        </div>
        <dl class="mt-2 flex flex-wrap items-start gap-x-6 gap-y-2 text-xs">
            <div v-if="category">
                <dt>Category</dt>
                <dd class="mt-1 flex items-center gap-1.5 text-text-primary">
                    <span
                        class="size-2 shrink-0 rounded-full"
                        :style="{ backgroundColor: category.color }" />
                    {{ category.name }}
                </dd>
            </div>
            <div v-if="task.stage">
                <dt>Stage</dt>
                <dd class="mt-1 text-text-primary">{{ task.stage }}</dd>
            </div>
            <div class="min-w-28">
                <dt>Progress</dt>
                <dd class="mt-1 text-text-primary">
                    <EstimatedTimeProgress
                        v-if="task.estimated_time"
                        :estimated="task.estimated_time"
                        :current="task.spent_time" />
                    <span v-else>{{ tracked }} tracked</span>
                </dd>
            </div>
        </dl>
        <TaskEditModal
            v-if="editing"
            v-model:show="editing"
            :task="task"
            :open-link-field="openLinkField"
            read-only-project />
    </section>
</template>
