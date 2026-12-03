# E2E Retest Report

## Metadata

- **Date:** 2026-12-02
- **Application:** Lẩu À la carte — Hệ thống Quản lý Nhà hàng
- **Application URL:** `http://localhost`
- **Test method:** Browser UI interactions only
- **Seed script:** Not rerun. Demo restaurants, tables, menu items, recipes, and a voucher were already visible.
- **Coverage:** 14 modules/features mapped; 10 Pass, 2 Fail, 2 Skipped/blocked.

## Coverage Results

| Module / feature | UI flows tested | Browser tools | Status | Notes |
|---|---|---|---|---|
| Customer home and offers | Opened customer preview; checked homepage content and available offer | `clickElement`, `readPage` | Pass | Homepage and seeded HOTPOT20 offer displayed. |
| Public menu | Opened menu; selected category; searched for “Lau Thai” | `clickElement`, `typeInPage`, `readPage` | Pass | Matching dish appeared with price; three seeded items were visible. |
| Staff login/logout | Logged in as manager, admin, and waiter; logged out at the end | `typeInPage`, `clickElement`, `readPage` | Pass | Login worked; final logout returned to the login page with a success message. |
| POS | Viewed open B01; opened an item; tested quantity increment/decrement | `clickElement`, `readPage` | Pass, partial | Menu and bill panel loaded. No order/payment was submitted to avoid creating an uncleanable transaction. |
| Table management | Filtered by area; viewed QR; validated empty form; created, edited, then deleted `AUTO_TEST_B99` | `clickElement`, `typeInPage`, `readPage` | Pass, with UI issue | CRUD and cleanup succeeded. The form remained open and reset after successful save. |
| KDS | Switched preparation/delivery tabs and kitchen-station filter | `clickElement`, `readPage` | Pass | Tabs responded; no active tickets existed to process. |
| Recipes & BOM | Viewed recipes; filtered by station; submitted an empty create form | `clickElement`, `readPage` | Pass | Three seeded BOM recipes displayed; required-name validation appeared. |
| Inventory | Viewed stock and PO screens; attempted to start a purchase order | `clickElement`, `readPage` | Fail / blocked | Stock list is empty; PO creation reports there are no ingredients at the branch. |
| Shelf-life control | Viewed NVL/BTP tabs and label preview | `clickElement`, `readPage` | Skipped | No branch ingredients were available to verify shelf-life data or labels. |
| Menu catalog | Searched for a seeded item; opened edit form; checked empty-form validation | `clickElement`, `typeInPage`, `readPage` | Pass | Seeded menu items displayed; required name and valid price checks appeared. |
| Promotions | Created `AUTO_TEST_20261202`, edited its name, verified it, then deleted it; opened campaign report | `clickElement`, `typeInPage`, `readPage` | Pass | CRUD and cleanup succeeded. Seeded HOTPOT20 remained. |
| Reports | Viewed revenue/cost, tips, and feedback; changed tip date range; clicked CSV export | `clickElement`, `readPage` | Pass, partial | Revenue, tips, and feedback showed zero activity. CSV was enabled and clicked, but browser output did not confirm a downloaded file. |
| Accounts & permissions | Searched users; filtered by Marketing; submitted a fully populated test-account form | `clickElement`, `typeInPage`, `readPage` | Fail | Marketing filter returned no rows despite a Marketing account in the unfiltered list. Account creation returned HTTP 422. |
| Grafana | Opened Grafana and submitted the empty login form | `openBrowserPage`, `clickElement`, `readPage` | Skipped | Grafana is reachable at `http://localhost:3000/login`, but no Grafana credentials were available. Empty-field validation works. |

## Defects and Blockers

### E2E-01 — Staff-account creation fails

- **Severity:** Major
- **Steps to reproduce:**
  1. Open **Accounts & permissions → Create staff account**.
  2. Enter a valid name, email, password, and phone number.
  3. Submit the form.
- **Actual result:** The request returns HTTP 422. The form displays the generic “Request validation failed” message on the email field.
- **Expected result:** A valid account is created, or a specific validation error identifies the invalid/missing field.
- **Cleanup:** No test account was created.

### E2E-02 — Marketing role filter hides an existing account

- **Severity:** Moderate
- **Steps to reproduce:**
  1. Open the unfiltered account list and observe `marketing@hotpot.vn`.
  2. Select **Marketing** in the role filter.
- **Actual result:** The table becomes empty although the Marketing account was present before filtering.
- **Expected result:** The Marketing account remains in the filtered results.

### E2E-03 — Table form remains open after successful save

- **Severity:** Minor
- **Steps to reproduce:**
  1. Create table `AUTO_TEST_B99`.
  2. Edit its capacity and save.
- **Actual result:** The change is applied and confirmed, but the dialog remains open, resets to the create form, and shows “Add new table.”
- **Expected result:** The form closes after a successful save, or remains in the same edit state with clear feedback.
- **Cleanup:** `AUTO_TEST_B99` was deleted through the UI.

### E2E-04 — Inventory-dependent flows blocked by missing ingredients

- **Severity:** Test-data blocker; root cause undetermined
- **Observed behavior:** Stock and shelf-life screens have no ingredients, while seeded menu items and BOM recipes reference ingredients. Purchase-order creation is blocked with “no ingredients at this branch.”
- **Impact:** Inventory and shelf-life workflows could not be meaningfully tested.

## Cleanup and Limitations

- The test campaign `AUTO_TEST_20261202` and table `AUTO_TEST_B99` were deleted through the UI.
- The supplier `AUTO_TEST_NhaCungCap` from a previous test session remains. The supplier list has no visible edit/delete action, so it could not be removed through the browser.
- No orders or payments were submitted.
- Grafana dashboards and full order/payment workflows remain untested.
- CSV export was clicked, but a completed download could not be confirmed from the browser output.
