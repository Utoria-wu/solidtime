<script setup lang="ts">
import { computed, inject, type ComputedRef } from 'vue';
import { ArrowTopRightOnSquareIcon, PencilSquareIcon } from '@heroicons/vue/20/solid';
import { renderNotes } from '@/packages/ui/src/utils/notes';
import type { Organization, TimeEntry } from '@/packages/api/src';
import { Button } from '@/packages/ui/src/Buttons';
import LoadingSpinner from '@/packages/ui/src/LoadingSpinner.vue';
import { formatHumanReadableDuration, getLocalizedDayJs } from '@/packages/ui/src/utils/time';
import { canUpdateTimeEntry } from '@/utils/permissions';
import { getCurrentMembershipId } from '@/utils/useUser';

const props = defineProps<{
    entries?: TimeEntry[];
    notes?: string | null;
    calendarDay?: boolean;
    compact?: boolean;
    allowEdit?: boolean;
    pending?: boolean;
    error?: boolean;
}>();
defineEmits<{ retry: []; edit: [entry: TimeEntry] }>();

const organization = inject<ComputedRef<Organization>>('organization');
const notesHtml = computed(() =>
    typeof props.notes === 'string' && props.notes.trim() ? renderNotes(props.notes) : ''
);

function duration(seconds: number) {
    if (seconds > 0 && seconds < 60) return '<1 min';
    return formatHumanReadableDuration(
        seconds,
        organization?.value.interval_format,
        organization?.value.number_format
    );
}

const entries = computed(() => {
    const source = [...(props.entries ?? [])];
    if (props.calendarDay) {
        source.sort((left, right) => Date.parse(left.start) - Date.parse(right.start));
    } else {
        source.reverse();
    }
    return source.map((entry) => {
        const start = getLocalizedDayJs(entry.start);
        const end = entry.end ? getLocalizedDayJs(entry.end) : null;
        const query = new URLSearchParams({ date: start.format('YYYY-MM-DD'), entry: entry.id });
        return {
            entry,
            startLabel: start.format('HH:mm'),
            endLabel: end?.format(start.isSame(end, 'day') ? 'HH:mm' : 'MMM D, HH:mm'),
            day: start.format('dddd, MMM D, YYYY'),
            url: '/calendar?' + query.toString(),
            notesHtml: renderNotes(entry.markdown_notes),
        };
    });
});
</script>

<template>
    <div>
        <section
            v-if="notesHtml"
            class="border-b border-default-background-separator"
            :class="compact ? 'mb-3 pb-3' : 'mb-5 pb-5'">
            <h3 class="mb-2 text-sm font-semibold">Task notes</h3>
            <div class="notes-preview break-words text-sm text-text-secondary" v-html="notesHtml" />
        </section>
        <section aria-label="Activity">
            <div v-if="!compact" class="flex items-center justify-between gap-3">
                <h3 v-if="!calendarDay" class="text-sm font-semibold">Activity</h3>
                <span v-if="calendarDay || props.entries" class="text-xs text-text-secondary">
                    {{ entries.length }} {{ entries.length === 1 ? 'time entry' : 'time entries' }}
                </span>
            </div>
            <div v-if="pending" class="flex justify-center" :class="compact ? 'py-3' : 'py-8'">
                <LoadingSpinner />
            </div>
            <div v-else-if="error" class="py-2 text-sm text-text-secondary" role="alert">
                Could not load time entries.
                <Button variant="ghost" size="sm" @click="$emit('retry')">Retry</Button>
            </div>
            <p
                v-else-if="!entries.length"
                class="text-sm text-text-secondary"
                :class="compact ? 'py-2' : 'py-4'">
                {{
                    calendarDay
                        ? 'You have no time entries for this project on this day.'
                        : 'You have no time entries linked to this task.'
                }}
            </p>
            <template v-for="(row, index) in entries" :key="row.entry.id">
                <p
                    v-if="!calendarDay && row.day !== entries[index - 1]?.day"
                    class="text-xs font-medium text-text-secondary"
                    :class="compact ? 'mb-1 mt-2' : 'mb-2 mt-4'">
                    {{ row.day }}
                </p>
                <article
                    :class="
                        compact
                            ? 'border-b border-default-background-separator py-2 last:border-b-0'
                            : 'mb-3 rounded-lg border border-default-background-separator px-4 py-3'
                    ">
                    <div class="flex items-start justify-between gap-3">
                        <h4 class="min-w-0 break-words text-sm font-medium">
                            {{ row.entry.description || 'Time entry' }}
                        </h4>
                        <span class="shrink-0 text-xs font-medium">
                            {{ row.entry.end ? duration(row.entry.duration ?? 0) : 'Running' }}
                        </span>
                    </div>
                    <p class="mt-1 text-xs text-text-secondary">
                        {{ row.startLabel }}{{ row.endLabel ? '–' + row.endLabel : '' }}
                        <slot name="entry-context" :entry="row.entry" />
                    </p>
                    <div
                        v-if="row.notesHtml"
                        class="notes-preview mt-3 break-words text-sm text-text-secondary"
                        v-html="row.notesHtml" />
                    <div class="flex items-center gap-1.5" :class="allowEdit ? 'mt-2' : 'mt-3'">
                        <a
                            :href="row.url"
                            class="inline-flex items-center gap-1 text-xs font-medium text-accent-400 hover:underline">
                            Open in Calendar <ArrowTopRightOnSquareIcon class="size-3" />
                        </a>
                        <Button
                            v-if="
                                allowEdit &&
                                canUpdateTimeEntry(row.entry.member_id, getCurrentMembershipId())
                            "
                            type="button"
                            variant="ghost"
                            size="icon"
                            class="size-7 text-icon-default hover:text-text-primary [&_svg]:size-3"
                            aria-label="Edit time entry"
                            aria-haspopup="dialog"
                            title="Edit time entry"
                            @click="$emit('edit', row.entry)">
                            <PencilSquareIcon aria-hidden="true" />
                        </Button>
                    </div>
                </article>
            </template>
        </section>
    </div>
</template>

<style scoped>
.notes-preview :deep(h1),
.notes-preview :deep(h2),
.notes-preview :deep(h3) {
    margin-bottom: 0.75rem;
    font-size: 1rem;
    font-weight: 600;
}
.notes-preview :deep(p),
.notes-preview :deep(ul),
.notes-preview :deep(ol) {
    margin-bottom: 0.75rem;
    line-height: 1.75;
}
.notes-preview :deep(ul) {
    padding-left: 1.25rem;
    list-style-type: disc;
}
.notes-preview :deep(ol) {
    padding-left: 1.25rem;
    list-style-type: decimal;
}
.notes-preview :deep(ul:has(> li > input[type='checkbox'])) {
    padding-left: 0;
    list-style: none;
}
.notes-preview :deep(input[type='checkbox']) {
    margin-right: 0.5rem;
}
.notes-preview :deep(a) {
    text-decoration: underline;
}
.notes-preview :deep(code) {
    font-family: monospace;
}
.notes-preview :deep(pre) {
    overflow-x: auto;
    padding: 0.75rem;
}
.notes-preview :deep(blockquote) {
    border-left: 2px solid currentColor;
    padding-left: 0.75rem;
}
.notes-preview :deep(:last-child) {
    margin-bottom: 0;
}
</style>
