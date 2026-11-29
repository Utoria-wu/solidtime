<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useEventListener } from '@vueuse/core';
import type { Dayjs } from 'dayjs';

const props = defineProps<{
    days: Dayjs[];
    rows: { id: string | null; name: string; color: string; values: number[]; total: number }[];
    totals: number[];
    total: number;
    todayDate: string;
    formatDuration: (seconds: number) => string;
}>();
const emit = defineEmits<{ select: [row: number, day: number] }>();

const dates = computed(() => {
    const todayIndex = props.days.findIndex(
        (date) => date.format('YYYY-MM-DD') === props.todayDate
    );
    return props.days.map((date, index) => ({
        key: date.format('YYYY-MM-DD'),
        label: date.format('ddd, MMM D, YYYY'),
        day: date.date(),
        weekend: date.day() === 0 || date.day() === 6,
        current: index === todayIndex,
        anchor:
            (index === 0 || date.date() % 5 === 0) &&
            (todayIndex === -1 || Math.abs(index - todayIndex) > 2),
    }));
});
const legend = [0, 1, 3600, 7200, 10800, 14400, 18000, 21600];

function tone(seconds: number, color = 'var(--color-text-secondary)') {
    if (!seconds) return;
    const hours = Math.floor(seconds / 3600);
    const percent = hours <= 6 ? 13 + hours * 4 : 37 + 13 * (1 - Math.exp(-(hours - 6) / 6));
    return `color-mix(in srgb, ${color} ${percent}%, transparent)`;
}

function legendTitle(seconds: number) {
    if (!seconds) return 'No tracked time';
    if (seconds < 3600) return 'Less than one hour';
    const hours = seconds / 3600;
    return `${hours}h to less than ${hours + 1}h`;
}

const tooltip = shallowRef<{
    date: string;
    duration: string;
    x: number;
    y: number;
    below: boolean;
}>();

function showTooltip(event: Event, date: string, seconds: number) {
    if (event instanceof PointerEvent && event.pointerType === 'touch') return;
    const rect = (event.currentTarget as HTMLButtonElement).getBoundingClientRect();
    const below = rect.top < 55;
    tooltip.value = {
        date,
        duration: seconds ? props.formatDuration(seconds) : 'No tracked time',
        x: rect.left + rect.width / 2,
        y: below ? rect.bottom + 6 : rect.top - 6,
        below,
    };
}

function hideTooltip() {
    tooltip.value = undefined;
}

useEventListener('scroll', hideTooltip, { capture: true, passive: true });
useEventListener('resize', hideTooltip);
</script>

<template>
    <div class="month-heatmap mx-2 sm:mx-4 lg:mx-6" data-testid="timesheet-month-heatmap">
        <div
            role="table"
            aria-label="Daily tracked time by project"
            class="rounded-xl border border-default-background-separator bg-card-background"
            :style="{ '--days': dates.length }">
            <div
                role="row"
                class="heat-row heat-band border-b border-default-background-separator text-text-secondary">
                <div role="columnheader">Project</div>
                <div role="columnheader" aria-label="Days of the month" class="heat-days">
                    <span
                        v-for="date in dates"
                        :key="date.key"
                        class="heat-date tabular-nums"
                        :class="{
                            'heat-date-anchor': date.anchor,
                            'text-text-tertiary': date.weekend && !date.current,
                            'heat-date-current': date.current,
                        }">
                        <span>{{ date.day }}</span>
                    </span>
                </div>
                <div role="columnheader" class="text-right">Total</div>
            </div>
            <div
                v-for="(row, rowIndex) in rows"
                :key="row.id ?? 'no-project'"
                role="row"
                class="heat-row border-b border-default-background-separator">
                <div role="rowheader" class="flex min-w-0 items-center gap-2">
                    <span
                        class="size-2.5 shrink-0 rounded-full"
                        :style="{ backgroundColor: row.color }"
                        aria-hidden="true" />
                    <span :title="row.name" class="truncate">{{ row.name }}</span>
                </div>
                <div role="cell" class="heat-days">
                    <button
                        v-for="(date, index) in dates"
                        :key="date.key"
                        type="button"
                        class="heat-day"
                        :aria-current="date.current ? 'date' : undefined"
                        :aria-label="`${row.name}, ${date.label}, ${row.values[index] ? formatDuration(row.values[index]!) : 'No tracked time'}`"
                        @pointerenter="showTooltip($event, date.label, row.values[index]!)"
                        @pointerleave="hideTooltip"
                        @focus="showTooltip($event, date.label, row.values[index]!)"
                        @blur="hideTooltip"
                        @keydown.esc="hideTooltip"
                        @click="
                            hideTooltip();
                            emit('select', rowIndex, index);
                        ">
                        <span
                            class="heat-mark bg-secondary"
                            :style="{ backgroundColor: tone(row.values[index]!, row.color) }"
                            aria-hidden="true" />
                    </button>
                </div>
                <div
                    role="cell"
                    class="truncate text-right font-semibold tabular-nums"
                    :title="formatDuration(row.total)">
                    {{ formatDuration(row.total) }}
                </div>
            </div>
            <div role="row" class="heat-row heat-band">
                <div role="rowheader" class="font-medium">Total</div>
                <div role="cell" class="heat-days min-w-0 text-center tabular-nums">
                    <span
                        v-for="(seconds, index) in totals"
                        :key="dates[index]!.key"
                        class="heat-day-total truncate"
                        :class="{ 'text-text-tertiary': !seconds }"
                        :title="seconds ? formatDuration(seconds) : undefined">
                        {{ seconds ? formatDuration(seconds) : '—' }}
                    </span>
                </div>
                <div role="cell" class="text-right font-semibold tabular-nums">
                    {{ formatDuration(total) }}
                </div>
            </div>
        </div>
        <div class="heat-legend text-xs text-text-secondary" aria-label="Daily tracked time scale">
            <span
                v-for="seconds in legend"
                :key="seconds"
                class="inline-flex items-center gap-1 whitespace-nowrap"
                :title="legendTitle(seconds)">
                <span
                    class="size-2.5 rounded-xs border border-default-background-separator bg-secondary"
                    :style="{ backgroundColor: tone(seconds) }"
                    aria-hidden="true" />
                {{ seconds === 1 ? '<1h' : formatDuration(seconds) }}
            </span>
        </div>
    </div>
    <Teleport to="body">
        <div
            v-if="tooltip"
            data-testid="month-heatmap-tooltip"
            aria-hidden="true"
            class="heat-tooltip pointer-events-none fixed z-50 flex items-center gap-2 whitespace-nowrap rounded-md border border-popover-border bg-popover px-2.5 py-1.5 text-xs text-text-secondary shadow-md"
            :class="tooltip.below ? '-translate-x-1/2' : '-translate-x-1/2 -translate-y-full'"
            :style="{
                '--tooltip-x': tooltip.x + 'px',
                top: tooltip.y + 'px',
            }">
            <span>{{ tooltip.date }}</span>
            <span class="font-medium tabular-nums text-text-primary">{{ tooltip.duration }}</span>
        </div>
    </Teleport>
</template>

<style scoped>
.month-heatmap {
    container-type: inline-size;
}
.heat-row {
    display: grid;
    grid-template-columns: clamp(4.5rem, 18cqi, 20rem) minmax(0, 1fr) clamp(3.75rem, 8cqi, 9rem);
    align-items: center;
    gap: clamp(0.375rem, 1cqi, 1rem);
    min-height: 2.625rem;
    padding-inline: clamp(0.5rem, 1.15cqi, 1rem);
    font-size: clamp(0.6875rem, 1.15cqi, 0.875rem);
}
.heat-band {
    min-height: 2rem;
    font-size: 0.75rem;
}
.heat-days {
    display: grid;
    grid-template-columns: repeat(var(--days), minmax(0, 1fr));
    gap: clamp(1px, 0.22cqi, 4px);
    min-width: 0;
}
.heat-date {
    display: grid;
    place-items: center;
    min-height: 1.875rem;
}
.heat-date-current {
    background: var(--theme-color-default-background);
    color: var(--color-text-primary);
    font-weight: 600;
}
.heat-day {
    display: grid;
    align-items: center;
    min-width: 0;
    height: 2.5rem;
    border-radius: 3px;
}
.heat-mark {
    height: 1.5rem;
    border-radius: clamp(1px, 0.35cqi, 4px);
}
.heat-day:is(:hover, :focus-visible) .heat-mark {
    box-shadow: inset 0 0 0 1px var(--color-text-secondary);
}
.heat-legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.25rem 0.75rem;
    padding: 0.625rem clamp(0.5rem, 1.15cqi, 1rem);
}
.heat-tooltip {
    left: clamp(7rem, var(--tooltip-x), calc(100vw - 7rem));
}
.heat-day-total {
    font-size: clamp(0.625rem, 0.55cqi, 0.75rem);
}
@container (width < 97rem) {
    .heat-day-total {
        visibility: hidden;
    }
}
@container (width < 54rem) {
    .heat-date:not(.heat-date-anchor, .heat-date-current) > span {
        visibility: hidden;
    }
}
@container (width < 36rem) {
    .heat-mark {
        height: 0.875rem;
    }
}
</style>
