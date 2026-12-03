# Edit time entries directly from Tags Activity

A small edit button next to Open in Calendar opens the existing time-entry editor while the Tags Activity drawer stays in place.

- The edit action respects the existing time-entry permissions.
- The drawer refreshes after saving. Removing the active tag removes the entry from that tag’s drawer.

![Tags Activity showing a small edit button next to each Calendar link](.github/feature-images/tag-activity-entry-edit-preview.png)

## Verification

- Verified a 12px icon with a 28px click area in a local browser against the running Solidtime API.
- Tested opening and canceling the editor, saving a description, removing the current tag, and reading the results back in the drawer.
- Checked project task Activity, Timesheet Activity, TypeScript, and the production build.

[Upstream Solidtime README](https://github.com/solidtime-io/solidtime#readme)
