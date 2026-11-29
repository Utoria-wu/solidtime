<script setup lang="ts">
import { computed, shallowRef } from 'vue';
import { useEventListener } from '@vueuse/core';
import type { Dayjs } from 'dayjs';
import { firstDayIndex } from '@/packages/ui/src/utils/time';

const props = defineProps<{
    days: Dayjs[];
    rows: { id: string | null; name: string; color: string; values: number[]; total: number }[];
    todayDate: string;
    formatDuration: (seconds: number) => string;
}>();
const emit = defineEmits<{ select: [row: number, day: number] }>();

const weeks = computed(() => {
    const groups: { index: number; date: string; label: string; day: number }[][] = [];
    for (const [index, date] of props.days.entries()) {
        if (index === 0 || date.day() === firstDayIndex.value) groups.push([]);
        groups.at(-1)!.push({
            index,
            date: date.format('YYYY-MM-DD'),
            label: date.format('ddd, MMM D, YYYY'),
            day: date.date(),
        });
    }
    return groups;
});
const weekColumns = computed(() => weeks.value.map((week) => `${week.length}fr`).join(' '));
const legend = [0, 1, 3600, 7200, 10800, 14400, 18000, 21600];

function tone(seconds: number) {
    if (!seconds) return 'var(--heat-empty)';
    const hours = Math.floor(seconds / 3600);
    const high = hours > 6;
    const percent = high ? 100 * (1 - Math.exp(-(hours - 6) / 8)) : (hours * 100) / 6;
    const from = high ? '--heat-six' : '--heat-light';
    const to = high ? '--heat-high' : '--heat-six';
    return `color-mix(in oklab, var(${from}), var(${to}) ${percent}%)`;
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
    <div class="month-heatmap" data-testid="timesheet-month-heatmap">
        <div
            role="table"
            aria-label="Daily tracked time by project"
            :style="{ '--week-columns': weekColumns }">
            <div
                role="row"
                class="heat-row heat-header border-y border-default-background-separator bg-background text-xs text-text-secondary">
                <div role="columnheader">Project</div>
                <div role="columnheader" aria-label="Days of the month" class="heat-weeks">
                    <div
                        v-for="week in weeks"
                        :key="week[0]!.date"
                        class="heat-week"
                        :style="{ '--week-days': week.length }">
                        <span class="w-max justify-self-center tabular-nums">{{
                            week[0]!.day
                        }}</span>
                    </div>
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
                    <span :title="row.name" class="truncate font-medium">{{ row.name }}</span>
                </div>
                <div role="cell" class="heat-weeks">
                    <div
                        v-for="week in weeks"
                        :key="week[0]!.date"
                        class="heat-week"
                        :style="{ '--week-days': week.length }">
                        <button
                            v-for="day in week"
                            :key="day.date"
                            type="button"
                            class="heat-day"
                            :aria-current="day.date === todayDate ? 'date' : undefined"
                            :aria-label="`${row.name}, ${day.label}, ${row.values[day.index] ? formatDuration(row.values[day.index]!) : 'No tracked time'}`"
                            @pointerenter="showTooltip($event, day.label, row.values[day.index]!)"
                            @pointerleave="hideTooltip"
                            @focus="showTooltip($event, day.label, row.values[day.index]!)"
                            @blur="hideTooltip"
                            @keydown.esc="hideTooltip"
                            @click="
                                hideTooltip();
                                emit('select', rowIndex, day.index);
                            ">
                            <span
                                class="heat-mark"
                                :style="{ backgroundColor: tone(row.values[day.index]!) }"
                                aria-hidden="true" />
                        </button>
                    </div>
                </div>
                <div
                    role="cell"
                    class="truncate text-right font-medium tabular-nums"
                    :title="formatDuration(row.total)">
                    {{ formatDuration(row.total) }}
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
                    class="size-2.5 rounded-xs"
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
    --heat-empty: light-dark(#edeef0, #30343a);
    --heat-light: light-dark(#deefed, #28474c);
    --heat-six: light-dark(#367f8e, #66b7c1);
    --heat-high: light-dark(#143b53, #cdf0ea);
    color-scheme: light;
    container-type: inline-size;
}
:global(.dark) .month-heatmap {
    color-scheme: dark;
}
.heat-row {
    display: grid;
    grid-template-columns: minmax(0, clamp(4.5rem, 17cqi, 14rem)) minmax(0, 1fr) clamp(
            3.75rem,
            7cqi,
            7rem
        );
    align-items: center;
    gap: clamp(0.375rem, 1cqi, 1rem);
    min-height: 3.125rem;
    padding-inline: clamp(0.5rem, 1.15cqi, 1rem);
    font-size: clamp(0.6875rem, 1.15cqi, 0.875rem);
}
.heat-header {
    min-height: 2rem;
    font-size: 0.75rem;
}
.heat-weeks,
.heat-week {
    display: grid;
    min-width: 0;
}
.heat-weeks {
    grid-template-columns: var(--week-columns);
    gap: clamp(2px, 0.65cqi, 9px);
}
.heat-week {
    grid-template-columns: repeat(var(--week-days), minmax(0, 1fr));
    gap: clamp(1px, 0.22cqi, 3px);
}
.heat-day {
    display: grid;
    align-items: center;
    min-width: 0;
    height: 2.375rem;
    border-radius: 3px;
}
.heat-mark {
    height: 1.125rem;
    border-radius: clamp(1px, 0.35cqi, 4px);
}
.heat-day:is(:hover, :focus-visible) .heat-mark,
.heat-day[aria-current='date'] .heat-mark {
    box-shadow: inset 0 -2px var(--theme-color-text-secondary);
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
@container (width < 36rem) {
    .heat-row {
        min-height: 2.75rem;
    }
    .heat-header {
        min-height: 1.75rem;
    }
    .heat-mark {
        height: 0.875rem;
    }
}
</style>
