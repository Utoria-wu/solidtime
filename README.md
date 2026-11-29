# Group Timesheet hours by project and show activity over time

When a project has several tasks, billable settings, or tags, its hours can be spread across several rows in the weekly Timesheet. I wanted to see how much time each project took this week and when work picked up or paused over a longer period.

## What changes

- **Days** shows a collapsible row for each project with daily hours and a weekly total. Expand a project to edit the existing task, billing, and tag rows.
- **Weeks** shows 12 weeks of actual hours by project. Select a week to open the daily Timesheet with the project expanded.
- **Months** fits the entire calendar month without horizontal scrolling. The table uses the same compact rows and project-colored cells as **Weeks**. Gray marks days without tracked time, and each project's color deepens in one-hour steps, with a legend through six hours. Hover over a date to see its recorded hours and minutes. The desktop grid shows dates, daily totals, and monthly totals aligned with the relevant cells. Narrow screens show fewer date labels while keeping every daily cell available.
- **Year** shows daily activity across the entire calendar year using compact project-colored bars. In **Months** and **Year**, select a date to open Activity for that project and day, including time entries, Markdown notes, and links to Calendar.
- **Days**, **Weeks**, and **Months** share the **Year** view's white table surface in light mode. The headers and totals use the same background, with subtle row separators and light empty cells.

![Weekly project totals showing periods of work and gaps](.github/feature-images/timesheet-history-weeks.png)

![Project hours by month for a calendar year](.github/feature-images/timesheet-history-year.png)

![An expanded project with editable daily entries](.github/feature-images/timesheet-history-days.png)

![Full-month Timesheet heatmap with project colors, daily totals, and an hourly legend](.github/feature-images/timesheet-month-heatmap.png)

![Activity drawer for a project and date selected on the monthly heatmap](.github/feature-images/timesheet-month-heatmap-activity.png)

![Full calendar year of daily activity bars in Timesheet Year](.github/feature-images/timesheet-year-daily.png)

Timesheet displays durations to the minute and keeps the underlying time entries at their original precision. Year looks up each entry's date directly when aggregating time.

## Verification

The heatmap was verified in a local browser with 22 sample projects. The 31-day and 28-day months fit without horizontal scrolling at viewport widths from 320 to 2560 pixels. I checked project colors, hourly thresholds and legend, date labels, totals, date navigation, hover and keyboard focus, and Activity for dates with and without records. The frontend build, TypeScript check, and 16 existing Timesheet tests passed.

I also compared the table backgrounds of all four views in a local browser. Expanding a project in **Days** showed editable time inputs, and selecting dates in **Months** opened the Activity panel for both populated and empty cells.

The frontend build passed. In a local browser I verified all 365 dates in 2026, minute-only durations, and Activity drawers for dates with and without records.

The monthly update was verified in Edge against a local Solidtime API, including November daily columns, populated and empty Activity drawers, Markdown notes, and the Year view. The production frontend build and TypeScript check passed.

I checked the four views with sample time entries. A week spanning October and November shows only October hours when opened from October, and shows the full week in Days. I also verified that time can be edited and saved in the expanded daily rows. The production build and 52 existing Timesheet tests passed.

[Solidtime project README](https://github.com/solidtime-io/solidtime/blob/main/README.md)
