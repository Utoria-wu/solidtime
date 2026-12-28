<script setup lang="ts">
import { useInterfaceLanguage } from '@/utils/useInterfaceLanguage';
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

defineProps<{
    kind: 'task' | 'project';
    name: string;
    busy: boolean;
}>();

const open = defineModel<boolean>('open', { required: true });
const emit = defineEmits<{ confirm: [] }>();
const { t } = useInterfaceLanguage();
</script>

<template>
    <AlertDialog v-model:open="open">
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>{{
                    kind === 'task'
                        ? t('Permanently delete task?')
                        : t('Permanently delete project?')
                }}</AlertDialogTitle>
                <AlertDialogDescription class="text-text-secondary">
                    <strong class="mb-2 block text-text-primary [overflow-wrap:anywhere]">{{
                        name
                    }}</strong>
                    {{
                        kind === 'task'
                            ? t(
                                  'This deletes the task, its history, timer sessions and task links. This cannot be undone.'
                              )
                            : t(
                                  'This removes the project, its memberships and tag links. This cannot be undone.'
                              )
                    }}
                    <span class="mt-2 block">
                        {{
                            kind === 'task'
                                ? t('Tasks with time entries cannot be deleted.')
                                : t('Projects with tasks or time entries cannot be deleted.')
                        }}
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
                    :disabled="busy"
                    @click="emit('confirm')">
                    {{ t('Delete permanently') }}
                </Button>
            </AlertDialogFooter>
        </AlertDialogContent>
    </AlertDialog>
</template>
