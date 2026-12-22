# NAVIGATION_GUIDELINES.md — VAAD HCM Platform

## 1. Purpose

Establish consistent navigation architecture, interaction patterns and information organisation across the VAAD Human Capital Management Platform.

The objective is to make navigation intuitive, predictable, accessible and scalable for administrators, HR personnel, managers and employees.

All existing and future navigation implementations must follow these guidelines.

## 2. Initial Assessment

Before creating or modifying navigation:

- Inspect the existing application navigation architecture.
- Identify the existing sidebar, header, navigation menus and breadcrumbs.
- Review all available application modules.
- Inspect role-based navigation configurations.
- Review route definitions and protected routes.
- Identify existing navigation components and reusable patterns.
- Examine responsive navigation behaviour.
- Identify duplicated, inconsistent or inaccessible navigation patterns.

Document the actual implementation before recommending structural changes.

Do not assume routes, modules or permissions that do not exist.

## 3. Navigation Philosophy

Navigation must prioritise:

- Simplicity.
- Predictability.
- Clear information hierarchy.
- Accessibility.
- Consistency.
- Role relevance.
- Scalability.
- Minimal navigation friction.

Users should always understand:

1. Where they currently are.
2. What other sections are available.
3. How to access frequently used features.
4. How to return to previous or parent sections.

Avoid unnecessary navigation levels and confusing menu structures.

## 4. Primary Navigation Architecture

Maintain a consistent application navigation structure.

The recommended application shell includes:

### Sidebar

The sidebar serves as the primary navigation mechanism.

It should:

- Display the VAAD HCM identity.
- Present relevant application modules.
- Group related navigation items.
- Highlight the currently active section.
- Support expandable navigation groups where necessary.
- Maintain consistent iconography.
- Support collapsed and expanded states where implemented.
- Provide predictable navigation behaviour.

### Top Navigation / Header

The header should provide access to appropriate global application functions, such as:

- Page context or breadcrumbs.
- Global search, where available.
- Notifications.
- User profile.
- Account settings.
- Session-related actions.

Do not overcrowd the header with unnecessary controls.

### Main Content Area

The content area should:

- Maintain a consistent relationship with the sidebar and header.
- Display clear page titles.
- Support breadcrumbs where appropriate.
- Provide sufficient content spacing.
- Avoid unnecessary nested navigation.
- Maintain consistent page-level layouts.

## 5. Module Organisation

Organise navigation according to actual platform functionality.

Potential module groupings include:

- Dashboard.
- Employee Management.
- Attendance Management.
- Leave Management.
- Payroll Management.
- Performance Management.
- Recruitment, if implemented.
- Reports and Analytics.
- Administration and Settings.

These are examples, not instructions to create missing modules.

Group related features logically and avoid exposing duplicate navigation destinations.

Navigation labels must use terminology familiar to HR professionals and employees.

## 6. Role-Based Navigation

Navigation must reflect the user's authorised responsibilities.

Supported application roles include:

- Admin.
- HR.
- Manager.
- Employee.

Guidelines:

- Display only relevant navigation items to each role.
- Respect the existing permission configuration.
- Avoid showing inaccessible destinations.
- Maintain consistent navigation patterns across roles.
- Ensure managers can easily access their relevant team operations.
- Ensure employees can access their personal HR information.
- Ensure HR personnel can access authorised HR operations.
- Ensure administrators can access authorised administrative functions.

Important security requirement:

Frontend navigation visibility is not an authorization mechanism.

All protected routes and backend operations must continue enforcing permissions independently.

Never assume that hiding a menu item protects the underlying functionality.

## 7. Active Navigation States

Clearly communicate the user's current location.

Navigation items should support appropriate:

- Default states.
- Hover states.
- Active states.
- Focus states.
- Disabled states.
- Expanded states.

Active states must be visually distinguishable without relying exclusively on colour.

Ensure active navigation remains correct when:

- Refreshing a page.
- Opening a route directly.
- Navigating between nested routes.
- Returning through browser history.

Avoid multiple unrelated menu items appearing active simultaneously.

## 8. Nested Navigation

Use nested navigation only when it improves information organisation.

Guidelines:

- Keep nesting levels minimal.
- Use clear parent-child relationships.
- Expand relevant parent groups when a child route is active.
- Maintain predictable expansion and collapse behaviour.
- Avoid unnecessarily long navigation menus.
- Ensure nested items remain accessible on smaller screens.

Do not create nested menus simply to accommodate poorly organised information architecture.

## 9. Breadcrumbs

Use breadcrumbs where they help users understand their location within the application.

Examples:

```text
Dashboard
Employees > Employee Directory
Employees > Employee Directory > Employee Profile
Payroll > Payroll Processing
Leave Management > Leave Requests
```

Guidelines:

- Use meaningful labels.
- Reflect the actual route hierarchy.
- Allow navigation to appropriate parent sections.
- Keep the current page identifiable.
- Avoid redundant breadcrumbs on simple pages.

Breadcrumbs should not replace the primary sidebar navigation.

## 10. Responsive Navigation

Navigation must work across desktop, tablet and mobile devices.

### Desktop

- Use the established sidebar layout.
- Maintain clear module groupings.
- Support sidebar collapse where appropriate.
- Keep the header accessible.

### Tablet

- Adapt sidebar width and behaviour.
- Prevent unnecessary content compression.
- Maintain accessible navigation controls.

### Mobile

- Use an appropriate mobile navigation pattern.
- Prevent navigation from obstructing important content.
- Provide clear menu open and close controls.
- Ensure touch targets are usable.
- Close temporary navigation drawers after successful navigation where appropriate.
- Preserve the user's current route.

Avoid horizontal overflow and inaccessible navigation menus.

## 11. Navigation Icons

Use the existing Lucide icon library and established icon conventions.

Guidelines:

- Use icons that clearly communicate their purpose.
- Maintain consistent icon dimensions.
- Avoid mixing unrelated icon styles.
- Do not use decorative icons unnecessarily.
- Provide accessible labels for icon-only controls.
- Ensure icons remain visually consistent across navigation levels.

Do not introduce another icon library without justification.

## 12. Search and Quick Access

Where supported by the existing application, navigation may include:

- Global search.
- Quick links.
- Recently accessed sections.
- Contextual shortcuts.

These features should improve navigation efficiency without creating unnecessary complexity.

Do not introduce new global search functionality simply as part of a navigation redesign.

## 13. Navigation Feedback and Behaviour

Navigation interactions must provide predictable feedback.

- Show active route states.
- Provide appropriate hover and focus feedback.
- Handle loading transitions appropriately.
- Display meaningful access-denied states.
- Handle unavailable routes gracefully.
- Prevent broken navigation destinations.
- Maintain browser back and forward compatibility.

Avoid unnecessary loading screens when navigation can happen immediately.

## 14. Accessibility

Navigation must follow accessibility best practices.

- Use semantic navigation elements.
- Provide descriptive accessible labels.
- Support keyboard navigation.
- Maintain visible focus indicators.
- Use appropriate ARIA attributes.
- Ensure expandable menus communicate their state.
- Maintain sufficient contrast.
- Ensure mobile navigation can be operated with assistive technologies.

Do not use clickable generic containers where semantic links or buttons are appropriate.

Use links for navigation and buttons for actions.

## 15. Routing and Technical Standards

Follow the existing routing architecture.

- Reuse existing route definitions.
- Avoid duplicated route configurations.
- Keep route paths consistent.
- Use protected route mechanisms already established.
- Preserve authentication and authorization behaviour.
- Handle invalid and unavailable routes appropriately.
- Avoid unnecessary redirects.
- Ensure direct URL access works correctly.

Do not modify backend authorization or authentication logic during isolated navigation improvements.

## 16. Navigation Performance

Navigation should remain responsive and efficient.

- Avoid unnecessary component re-renders.
- Avoid redundant route calculations.
- Use lazy loading where appropriate.
- Avoid unnecessary API requests during navigation.
- Preserve application state where required.
- Avoid excessive animations.

Prioritise reliable navigation over decorative transitions.

## 17. AI Coding Agent Instructions

Claude Code and Codex must follow these instructions when working on navigation:

1. Inspect the existing routing and navigation architecture first.
2. Read `DESIGN_PRINCIPLES.md`.
3. Read `DESIGN_SYSTEM.md`.
4. Read `COMPONENT_GUIDELINES.md`.
5. Follow this navigation guideline.
6. Preserve existing routes and working navigation.
7. Respect existing role and permission configurations.
8. Reuse established navigation components.
9. Avoid unnecessary architectural changes.
10. Do not invent unavailable modules or routes.
11. Do not weaken authentication or authorization.
12. Test navigation across relevant user roles.
13. Verify nested routes and direct URL access.
14. Verify responsive behaviour.
15. Document significant navigation architecture changes.

## 18. Maintenance Rules

Update this document when:

- Navigation architecture changes significantly.
- New global navigation patterns are introduced.
- Role-based navigation conventions change.
- Responsive navigation behaviour changes.
- Routing standards are modified.

Do not update this document for routine route additions or minor navigation bug fixes unless they introduce a new standard.

## Final Objective

VAAD HCM navigation should provide a clear, predictable and efficient way for every authorised user to access the functionality relevant to their responsibilities.

The navigation experience must remain consistent across modules, scalable as the platform grows, accessible across devices and secure through proper backend authorization.