# Show tagged time entries in Tags Activity

A tag can be applied directly to a time entry. Opening that tag now shows its time entries even when there are no tasks in tagged projects.

- Tagged time entries show the description, date, time, duration, optional project, and a Calendar link.
- Tasks from projects with the tag remain available in the same drawer.

![Tags Activity showing sample time entries without a linked task](.github/feature-images/tag-entry-activity-preview.png)

## Verification

- Verified in a local browser against the Solidtime API with two directly tagged entries without tasks, including a record without a project.
- Checked that unrelated entries stayed out of the results and that an empty tag, task Activity, and Timesheet Activity still worked.
- The production build, TypeScript check, and 18 related unit tests passed.

[Upstream Solidtime README](https://github.com/solidtime-io/solidtime#readme)
