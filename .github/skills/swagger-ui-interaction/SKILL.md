---
name: swagger-ui-interaction
description: 'Interact with Swagger UI for API testing and verification. Use when testing REST APIs through the browser-based Swagger UI at /docs, executing endpoints, verifying RBAC boundaries, checking OpenAPI specs, or performing E2E API verification without terminal tools (curl/wget).'
argument-hint: 'Swagger UI URL and endpoint to test'
user-invocable: true
---

# Swagger UI Interaction Skill

## When to Use
- Testing REST API endpoints through the browser-based Swagger UI at `/docs`
- Verifying RBAC (Role-Based Access Control) boundaries by executing endpoints with different user roles
- Checking OpenAPI specifications for all microservices
- Performing E2E API verification without using terminal tools (curl, wget, scripts)
- Validating API responses, status codes, and response bodies
- Testing authentication flows (login, session cookies, logout)

## Prerequisites
- The application stack must be running (Docker Compose or local dev server)
- The Nginx API Gateway must be accessible at `http://localhost` (or configured host)
- The unified Swagger UI must be available at `http://localhost/docs`
- OpenAPI specs must be proxied at `/api/docs/{service}/openapi.json`

## Procedure

### Step 1: Open Swagger UI in Browser
1. Use the `open_browser_page` tool to navigate to `http://localhost/docs`
2. Wait for the page to fully load (Swagger UI with all service endpoints)
3. Verify the page title and that endpoints are listed

### Step 2: Select Target Service & Endpoint
1. Use `read_page` to inspect the Swagger UI page structure
2. Identify the target service section (e.g., "User Auth Service", "Restaurant Service")
3. Locate the specific endpoint (e.g., `POST /api/v1/auth/login`)
4. Note the HTTP method, path, and required parameters

### Step 3: Execute "Try it out" (Playwright)
1. Use `run_playwright_code` to click the "Try it out" button:
   ```js
   await page.click('button:has-text("Try it out")');
   ```
2. Fill in required parameters using Playwright:
   - **Path parameters**: `await page.fill('input[placeholder="..."]', 'value');`
   - **Query parameters**: `await page.fill('input[name="..."]', 'value');`
   - **Request body**: `await page.fill('textarea', JSON.stringify(body));`
3. Click the "Execute" button:
   ```js
   await page.click('button:has-text("Execute")');
   ```
4. Wait for the response to appear:
   ```js
   await page.waitForSelector('.response-col_status', { timeout: 10000 });
   ```

### Step 4: Verify Response (Playwright)
1. Extract the response status code:
   ```js
   const status = await page.textContent('.response-col_status');
   ```
2. Extract the response body:
   ```js
   const body = await page.textContent('.response-col_description pre');
   ```
3. Check response headers for cookies:
   ```js
   const headers = await page.textContent('.response-headers-table');
   ```
4. Take a screenshot for documentation:
   ```js
   await page.screenshot({ path: 'swagger-response.png' });
   ```

### Step 5: Test Authentication Flow (Playwright)
1. Navigate to the login endpoint and expand it:
   ```js
   await page.click('text=POST /api/v1/auth/login');
   await page.click('button:has-text("Try it out")');
   ```
2. Fill in credentials:
   ```js
   await page.fill('textarea', JSON.stringify({
     email: "admin@hotpot.vn",
     password: "DemoPass123!"
   }));
   ```
3. Execute and verify:
   ```js
   await page.click('button:has-text("Execute")');
   await page.waitForSelector('.response-col_status');
   const status = await page.textContent('.response-col_status');
   // Expected: 200
   ```
4. Verify session cookie in response headers:
   ```js
   const headers = await page.textContent('.response-headers-table');
   // Should contain Set-Cookie with session_id
   ```
5. To test different roles, logout first:
   ```js
   await page.click('text=POST /api/v1/auth/logout');
   await page.click('button:has-text("Try it out")');
   await page.click('button:has-text("Execute")');
   ```

### Step 6: Test RBAC Boundaries (Playwright)
1. Login with a restricted role (e.g., Waiter):
   ```js
   // Login as waiter.q1@hotpot.vn
   ```
2. Navigate to an admin-only endpoint:
   ```js
   await page.click('text=GET /api/v1/users');
   await page.click('button:has-text("Try it out")');
   await page.click('button:has-text("Execute")');
   ```
3. Verify 403 Forbidden:
   ```js
   const status = await page.textContent('.response-col_status');
   // Expected: 403
   ```
4. Login with admin role and re-test:
   ```js
   // Login as admin@hotpot.vn
   // Re-execute GET /api/v1/users
   // Expected: 200 OK with user list
   ```

### Step 7: Verify OpenAPI Specs (Playwright)
1. Navigate to the OpenAPI spec URL:
   ```js
   await page.goto('http://localhost/api/docs/user-auth/openapi.json');
   ```
2. Verify the JSON is valid:
   ```js
   const content = await page.textContent('pre');
   const spec = JSON.parse(content);
   // Verify spec has paths, components, info
   ```
3. Check that all expected endpoints are present:
   ```js
   const paths = Object.keys(spec.paths);
   // Verify paths include /api/v1/auth/login, /api/v1/users, etc.
   ```
4. Take a screenshot of the spec:
   ```js
   await page.screenshot({ path: 'openapi-spec.png' });
   ```

## Common Test Scenarios

### Authentication Test
```
Endpoint: POST /api/v1/auth/login
Body: {"email": "admin@hotpot.vn", "password": "DemoPass123!"}
Expected: 200 OK, Set-Cookie header with session_id
```

### RBAC Boundary Test
```
1. Login as waiter.q1@hotpot.vn (bitmask 73)
2. Execute GET /api/v1/users
3. Expected: 403 Forbidden
4. Login as admin@hotpot.vn (bitmask 775)
5. Execute GET /api/v1/users
6. Expected: 200 OK with user list
```

### Order Creation Test
```
Endpoint: POST /api/v1/orders
Body: {"table_session_id": "...", "items": [...]}
Expected: 201 Created with order details
```

### Payment Settlement Test
```
Endpoint: POST /api/v1/payments/settle
Body: {"order_id": "...", "amount": 100000, "tip_amount": 20000, "method": "cash"}
Expected: 200 OK with payment confirmation
```

## Playwright Code Examples

### Full Authentication + RBAC Test Flow
```js
// 1. Open Swagger UI
await page.goto('http://localhost/docs');

// 2. Login as waiter
await page.click('text=POST /api/v1/auth/login');
await page.click('button:has-text("Try it out")');
await page.fill('textarea', JSON.stringify({
  email: "waiter.q1@hotpot.vn",
  password: "DemoPass123!"
}));
await page.click('button:has-text("Execute")');
await page.waitForSelector('.response-col_status');

// 3. Test RBAC boundary - should get 403
await page.click('text=GET /api/v1/users');
await page.click('button:has-text("Try it out")');
await page.click('button:has-text("Execute")');
await page.waitForSelector('.response-col_status');
const status403 = await page.textContent('.response-col_status');
console.log('Waiter accessing /users:', status403); // Expected: 403

// 4. Logout
await page.click('text=POST /api/v1/auth/logout');
await page.click('button:has-text("Try it out")');
await page.click('button:has-text("Execute")');

// 5. Login as admin
await page.click('text=POST /api/v1/auth/login');
await page.click('button:has-text("Try it out")');
await page.fill('textarea', JSON.stringify({
  email: "admin@hotpot.vn",
  password: "DemoPass123!"
}));
await page.click('button:has-text("Execute")');
await page.waitForSelector('.response-col_status');

// 6. Test admin access - should get 200
await page.click('text=GET /api/v1/users');
await page.click('button:has-text("Try it out")');
await page.click('button:has-text("Execute")');
await page.waitForSelector('.response-col_status');
const status200 = await page.textContent('.response-col_status');
console.log('Admin accessing /users:', status200); // Expected: 200
```

### Screenshot Capture for Documentation
```js
// Capture full page screenshot
await page.screenshot({ path: 'swagger-ui-full.png', fullPage: true });

// Capture specific endpoint response
await page.screenshot({ path: 'login-response.png' });

// Capture OpenAPI spec
await page.goto('http://localhost/api/docs/user-auth/openapi.json');
await page.screenshot({ path: 'openapi-spec.png', fullPage: true });
```

## Playwright Troubleshooting
- **Element not found**: Swagger UI uses dynamic rendering; use `waitForSelector` with appropriate timeout
- **Click not working**: Try `page.click('button:has-text("Try it out")', { force: true })`
- **Textarea not filling**: Use `page.fill('textarea', value)` or `page.type('textarea', value, { delay: 50 })`
- **Response not appearing**: Increase timeout in `waitForSelector('.response-col_status', { timeout: 15000 })`
- **Session cookie not persisting**: Ensure browser context maintains cookies; use `page.context().cookies()`
- **CORS errors in console**: Check Nginx CORS configuration; may need to disable CORS for testing
- **Swagger UI slow to load**: Wait for network idle: `await page.waitForLoadState('networkidle')`

## Troubleshooting
- **Swagger UI not loading**: Check if Nginx gateway is running and `/docs` route is configured
- **401 Unauthorized**: Session cookie may have expired; re-login
- **403 Forbidden**: User role lacks required permission bitmask; check RBAC configuration
- **422 Unprocessable Entity**: Request body doesn't match OpenAPI schema; check field types and required fields
- **CORS errors**: Verify Nginx CORS configuration and allowed origins
- **Network errors**: Check if backend service is running and healthy

## Related Files
- `services/frontend/nginx.conf` — Nginx routing for Swagger UI and OpenAPI specs
- `docs/TOTAL_BROWSER_E2E_TEST_PLAN.md` — Comprehensive browser E2E test plan
- `docs/TEST_PLAN.md` — Use Case to Test Case traceability matrix