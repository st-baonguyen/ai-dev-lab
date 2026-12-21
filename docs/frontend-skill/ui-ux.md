Action Confirmation (Modal/Dialog)

- Destructive actions (Delete, Purge, Cancel order, Overwrite) must require a confirmation Modal.
- Advanced: For critical data, require users to retype a confirmation string (e.g., type the project name to delete) instead of just clicking a "Delete" button.
- Button States: Buttons performing dangerous or destructive actions must use warning colors (Semantic Color: Red/Destructive). The placement of "Confirm" and "Cancel" buttons must be consistent across the entire system (e.g., Primary action button on the right, Cancel button on the left).

Loading States & Real-Time Feedback

- Prevent Double Submission: Immediately upon clicking Submit/Delete, the button must switch to a Disabled state and show a Spinner/Loading indicator to prevent duplicate requests from multiple clicks.
- Skeleton Loading / Progress Indicator: Use Skeleton Screens when loading pages or data instead of displaying a blank screen or a centered spinner. When uploading large files or executing long processes, display a percentage progress bar (% progress).
- Result Notifications (Toast Notifications/Alerts): Clear Toast messages must be shown for both successful and failed operations.
  - Success: Concise, auto-dismisses after 3–5 seconds.
  - Error: Clearly states the error reason (if possible) and suggested fix; does not auto-dismiss too quickly so the user has time to read it.

Form & Data Handling

- Inline Validation: Trigger error messages directly at the input field upon invalid input (Validate on Blur or on Change after user interaction), avoiding scenarios where errors are only shown top-to-bottom after hitting Submit.
- Unsaved Changes Guard: If a user navigates away or closes the tab with an incomplete form, display a prompt: "You have unsaved changes. Are you sure you want to leave?" (beforeunload event).
- Auto-Focus & Keyboard Navigation: Automatically focus on the first input field or default button when a Popup/Modal opens. Support keyboard shortcuts: press Enter to Submit, Esc to close the Modal.

Empty & Error States

- Empty States: Do not leave a blank container when a list or table has no data. Display a subtle illustration alongside a friendly message (e.g., "No orders found") and a suggested action button (e.g., "Create new order").
- Error Handling: Display a clear error UI with a "Retry" button during API errors or network disconnections. Use React Error Boundaries (or equivalent) to prevent a localized component crash from breaking the entire application.
