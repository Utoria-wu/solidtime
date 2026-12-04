<?php

declare(strict_types=1);

namespace App\Http\Requests\V1\Task;

use App\Http\Requests\V1\BaseFormRequest;
use App\Models\Organization;
use App\Models\Task;
use App\Models\TaskRelationship;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Korridor\LaravelModelValidationRules\Rules\UniqueEloquent;

/**
 * @property Organization $organization Organization from model binding
 * @property Task|null $task Task from model binding
 */
class TaskUpdateRequest extends BaseFormRequest
{
    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, array<string|ValidationRule>>
     */
    public function rules(): array
    {
        $name = ['required', 'string', 'min:1', 'max:255'];
        $destination = $this->input('project_id');
        if (! is_string($destination) || ! Str::isUuid($destination) || strtolower($destination) === $this->task?->project_id) {
            $name[] = UniqueEloquent::make(Task::class, 'name', function (Builder $builder): Builder {
                /** @var Builder<Task> $builder */
                return $builder->where('project_id', '=', $this->task?->project_id);
            })->ignore($this->task?->getKey())->withCustomTranslation('validation.task_name_already_exists');
        }

        return [
            'project_id' => ['sometimes', 'required', 'uuid', Rule::exists('projects', 'id')->where('organization_id', $this->organization->id)],
            'name' => $name,
            'is_canceled' => ['sometimes', 'boolean', 'prohibits:is_done'],
            'is_done' => [
                'boolean',
            ],
            // Both dates must be sent together. Send both as null to clear them.
            'category_id' => ['nullable', 'uuid', Rule::exists('task_categories', 'id')->where('organization_id', $this->organization->id)->where(fn ($query) => $query->whereNull('archived_at')->orWhere('id', $this->task?->category_id))],
            'stage' => ['nullable', 'string', 'max:100'],
            'completion_notes' => ['nullable', 'string', 'max:10000'],
            'markdown_notes' => ['nullable', 'string', 'max:10000'],
            'relationship' => ['sometimes', 'required', 'array:related_task_id,kind'],
            'relationship.related_task_id' => ['required_with:relationship', 'uuid'],
            'relationship.kind' => ['required_with:relationship', Rule::in(TaskRelationship::KINDS)],
            'start_date' => ['present_with:due_date', 'required_with:due_date', 'nullable', 'date_format:Y-m-d'],
            'due_date' => ['present_with:start_date', 'nullable', 'date_format:Y-m-d', 'after_or_equal:start_date'],
            // Estimated time in seconds
            'estimated_time' => [
                'nullable',
                'integer',
                'min:0',
                'max:2147483647',
            ],
        ];
    }

    public function getIsDone(): bool
    {
        assert($this->has('is_done'));

        return $this->boolean('is_done');
    }

    public function getEstimatedTime(): ?int
    {
        $input = $this->input('estimated_time');

        return $input !== null && $input !== 0 ? (int) $this->input('estimated_time') : null;
    }
}
