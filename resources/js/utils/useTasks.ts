import { defineStore } from 'pinia';
import { getCurrentOrganizationId } from '@/utils/useUser';
import { api } from '@/packages/api/src';
import type { CreateTaskBody, Task, UpdateTaskBody } from '@/packages/api/src';
import { useNotificationsStore } from '@/utils/notification';
import { useQueryClient } from '@tanstack/vue-query';

export const useTasksStore = defineStore('tasks', () => {
    const { handleApiRequestNotifications } = useNotificationsStore();
    const queryClient = useQueryClient();

    async function updateTask(taskId: string, taskBody: UpdateTaskBody) {
        const organizationId = getCurrentOrganizationId();
        if (organizationId) {
            const result = await handleApiRequestNotifications(
                () =>
                    api.updateTask(taskBody, {
                        params: {
                            task: taskId,
                            organization: organizationId,
                        },
                    }),
                'Task updated successfully',
                'Failed to update task'
            );
            if (result) {
                const queryKey = ['tasks', organizationId];
                await queryClient.cancelQueries({ queryKey });
                queryClient.setQueryData<{ data: Task[] }>(queryKey, (previous) =>
                    previous && {
                        ...previous,
                        data: previous.data.map((task) => task.id === taskId ? result.data : task),
                    }
                );
                void queryClient.invalidateQueries({ queryKey });
                if (taskBody.relationship) {
                    void queryClient.invalidateQueries({
                        queryKey: ['taskRelationships', organizationId],
                    });
                }
            }
            if (result && taskBody.project_id) {
                for (const key of ['projects', 'timeEntries', 'taskHistory', 'goals']) {
                    void queryClient.invalidateQueries({ queryKey: [key] });
                }
            }
            return result;
        }
    }

    async function createTask(task: CreateTaskBody) {
        const organizationId = getCurrentOrganizationId();
        if (organizationId) {
            const result = await handleApiRequestNotifications(
                () =>
                    api.createTask(task, {
                        params: {
                            organization: organizationId,
                        },
                    }),
                'Task created successfully',
                'Failed to create task'
            );
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            if (result && task.relationship) {
                void queryClient.invalidateQueries({
                    queryKey: ['taskRelationships', organizationId],
                });
            }
            return result;
        }
    }

    async function deleteTask(taskId: string) {
        const organizationId = getCurrentOrganizationId();
        if (organizationId) {
            const result = await handleApiRequestNotifications(
                () =>
                    api.deleteTask(undefined, {
                        params: {
                            organization: organizationId,
                            task: taskId,
                        },
                    }),
                'Task deleted successfully',
                'Failed to delete task'
            );
            queryClient.invalidateQueries({ queryKey: ['tasks'] });
            return result;
        }
    }

    return {
        updateTask,
        createTask,
        deleteTask,
    };
});
