# OpsFlow User Guide

OpsFlow lets employees submit requests, managers review requests assigned to them, and administrators oversee requests across the application.

## Sign in and navigate

Open OpsFlow using the web address supplied by your organisation, then enter the email address and password for your account. The application does not currently provide a sign-up screen; ask your OpsFlow administrator for an account. Local development demo accounts are listed in the project README and should only be used in a development environment.

Use the navigation menu to open **Dashboard** or **Requests**. Managers and administrators also see **Approvals**. Administrators see an **Admin** item, which is currently a placeholder. To sign out, open the user menu in the top right and choose **Logout**.

## What each role can do

| Role | Access |
|---|---|
| Employee | View their own requests, create and submit requests, comment on their own requests, and cancel their own requests while they are still active. |
| Manager | View requests they submitted and requests assigned to them; review their assigned requests; comment on requests they are assigned to. |
| Admin | View all requests, review any submitted request, comment on requests, and cancel an active request. |

Request access is enforced by the server. Seeing a request in the interface does not grant permission to change it.

## Create and submit a request

1. Open **Requests** and choose **New request**.
2. Enter a title, choose a category, and describe what you need. The title must be 5–100 characters and the description 10–2,000 characters.
3. Choose **Save Draft** to keep the request as a draft, or **Submit** to send it for review now. Both actions require valid title, category, and description fields.
4. After submission, the request is assigned to a manager automatically. You can follow its status from **Requests** or the **Dashboard**.

Available categories are Equipment, Training, Software access, Expense, Leave, and Other.

## Find and follow requests

On **Requests**, search by words in the title or description, or filter by status and category. Choose **Clear filters** to remove the filters. Select a table heading such as **Title**, **Status**, or **Last updated** to change its sort order. Use the table controls to move between pages or show 10, 20, or 50 requests per page.

Open a request from its row to see its details, assigned reviewer, dates, comments, and activity history. The activity history records actions and who performed them.

## Work with a request

- **Drafts:** The owner can submit a draft. Draft editing is not yet available in the current interface; the **Edit draft** screen is a placeholder.
- **Comments:** The request owner, assigned manager, and administrators can add comments. Comments must be 2–1,000 characters.
- **Cancel:** The request owner or an administrator can cancel a request that has not already been approved, rejected, or cancelled. Confirm the action in the dialog; cancellation closes the workflow.
- **After submission:** Requests cannot be edited through the interface once submitted. If information is wrong, contact the assigned reviewer or your administrator.

## Review requests (Managers and Admins)

1. Open **Approvals** to see the review queue. Managers see requests assigned to them; administrators can review all submitted or under-review requests.
2. Search or filter the queue as needed. The summary shows the pending and overdue counts. A request is counted as overdue after two days.
3. Choose the request to inspect its details and comments, or use the queue’s approve/reject actions.
4. Approving completes the request. Rejecting requires a reason of 5–1,000 characters so the requester understands the decision.

Managers can approve or reject only requests assigned to them. Administrators can act on any active request.

## Request statuses

| Status | Meaning |
|---|---|
| Draft | Saved by the employee and not yet submitted. |
| Submitted | Sent for review and assigned to a manager. |
| Under review | Being considered by a reviewer. |
| Approved | Accepted; the workflow is complete. |
| Rejected | Declined; the rejection reason appears in the request details. |
| Cancelled | Cancelled by its owner or an administrator; the workflow is closed. |

## If something goes wrong

- **You cannot sign in:** Check the email and password you were given. Use **Logout** and sign in again if the page shows an expired session. Contact your administrator if your credentials do not work.
- **You cannot open a request:** Employees can open their own requests; managers can open requests assigned to them or created by them; administrators can open all requests.
- **The Approvals menu is missing:** Only Manager and Admin accounts have access to it. Contact your administrator if your role is incorrect.
- **A request will not submit:** Check that the title, category, and description meet the limits above. If submission still fails, contact your administrator; a manager must be available for assignment.
- **The page cannot load data:** Check your network connection and retry. If the issue continues, contact your OpsFlow administrator.

## Current interface limitations

The profile and Admin pages are placeholders. There is no in-app account creation, password reset, or draft-edit form yet. Contact your organisation's OpsFlow administrator for account help or corrections to a submitted request.
