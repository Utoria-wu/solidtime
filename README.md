# Confirm project and task deletion

Choosing **Delete** in a menu used to send the request immediately. It now opens a dialog that names the selected project or task and explains which records the operation affects. **Cancel** receives focus. Pressing Escape or pressing Enter with Cancel focused closes the dialog without sending a request.

## Where it applies

| Item | Entry points | Existing deletion rules |
| --- | --- | --- |
| Project | Actions menu and context menu for active and archived projects | Tasks or time entries prevent deletion. Successful deletion removes the project, its memberships and its tag associations. |
| Task | Actions menu on active, done and canceled tasks, the project schedule and the cross-project schedule | Time entries prevent deletion. Successful deletion also removes task history, timer sessions and links to other tasks. |

Only **Delete permanently** submits the request. The UI guards against repeated clicks while the request is in progress. Archive, cancel-task and restore-task actions are unchanged. The server continues to enforce permissions and dependencies. This change adds no migrations, undo period or recycle bin.

## Preview

Both dialogs use the same component, with English and Simplified Chinese text. These screenshots show sample records.

| Project | Task |
| --- | --- |
| ![Light theme confirmation for the Orion and Co project](.github/feature-images/project-delete-light.png) | ![Light theme confirmation for the Review release notes task](.github/feature-images/task-delete-light.png) |
| ![Dark theme project confirmation with Cancel and Delete permanently](.github/feature-images/project-delete-dark.png) | ![Dark theme task confirmation with Cancel and Delete permanently](.github/feature-images/task-delete-dark.png) |

## Verification

- Built the production frontend and updated the project and task Playwright specs.
- Exercised both languages with a local browser and intercepted API calls. Checked the target name, initial focus, Cancel, Escape, default Enter, duplicate clicks, API rejection and successful list refresh.
- Checked light and dark themes. The white text on the delete button measured 4.83 to 1 contrast at rest and 6.47 to 1 on hover.
- Checked the deployed menus with an authenticated browser and a write guard. Dismissed dialogs and compared record IDs after reload. Successful and rejected deletions were tested only against simulated responses.

[Upstream Solidtime README](https://github.com/solidtime-io/solidtime#readme)
