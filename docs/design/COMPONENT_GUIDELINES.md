# COMPONENT_GUIDELINES.md — VAAD HCM Platform

## 1. Purpose

Establish consistent engineering and implementation standards for all UI components within the VAAD Human Capital Management Platform.

This document governs how components are designed, structured, implemented, reused, tested and maintained.

The objective is to ensure that every component is:

- Reusable.
- Maintainable.
- Accessible.
- Consistent.
- Type-safe.
- Responsive.
- Performant.
- Scalable.

These guidelines apply to existing components, new components and future UI improvements.

## 2. Component Architecture

### Reusability First

Before creating a new component:

1. Inspect the existing component library.
2. Identify whether an equivalent component already exists.
3. Determine whether an existing component can be extended.
4. Create a new component only when necessary.

Avoid duplicate implementations of similar UI elements.

### Separation of Concerns

Components should have clearly defined responsibilities.

- Keep presentation separate from business logic where practical.
- Avoid components handling unrelated responsibilities.
- Extract reusable logic into custom hooks where appropriate.
- Keep API communication outside purely presentational components.
- Avoid unnecessary coupling between modules.

### Component Composition

Prefer composition over unnecessarily complex components.

Use smaller components to build more complex interfaces.

Avoid deeply nested components and excessive conditional rendering.

## 3. Project Structure

Follow the existing project architecture and naming conventions.

Recommended organisation, subject to the actual codebase:

```text
src/
├── components/
│   ├── ui/
│   ├── shared/
│   ├── forms/
│   ├── tables/
│   └── layout/
├── features/
│   ├── employees/
│   ├── attendance/
│   ├── payroll/
│   ├── leave/
│   └── performance/
├── hooks/
├── lib/
├── services/
└── types/
```

Guidelines:

- `ui/`: Generic reusable interface primitives.
- `shared/`: Application-wide shared components.
- `forms/`: Reusable form elements and patterns.
- `tables/`: Shared table functionality.
- `layout/`: Application shell and navigation.
- `features/`: Module-specific components and functionality.
- `hooks/`: Reusable React hooks.
- `services/`: API communication and service functions.
- `types/`: Shared TypeScript definitions.

Do not restructure the existing application simply to match this example.

## 4. Naming Conventions

Use clear, descriptive and consistent names.

- Components: PascalCase.
- Hooks: camelCase prefixed with `use`.
- Utilities: camelCase.
- Types and interfaces: PascalCase.
- Constants: UPPER_SNAKE_CASE where appropriate.
- Component files: Follow the existing project convention.

Examples:

```text
EmployeeTable.tsx
EmployeeForm.tsx
StatusBadge.tsx
ConfirmDialog.tsx
useEmployeeFilters.ts
employee.service.ts
```

Avoid vague names such as `Component1`, `CommonBox` or `NewTable`.

## 5. TypeScript Standards

Type safety is mandatory.

- Define explicit component prop types.
- Avoid TypeScript `any`.
- Prefer interfaces for extensible object contracts.
- Use appropriate union types for component variants and states.
- Handle optional properties explicitly.
- Avoid unnecessary type assertions.
- Reuse existing domain types where appropriate.

Example:

```tsx
interface StatusBadgeProps {
  status: "active" | "inactive" | "pending";
  label?: string;
}

export function StatusBadge({
  status,
  label,
}: StatusBadgeProps) {
  return (
    <span data-status={status}>
      {label ?? status}
    </span>
  );
}
```

The example demonstrates the typing approach. Actual styling must follow the established design system.

## 6. Shared Component Standards

### Buttons

All buttons should:

- Use consistent variants and sizes.
- Support disabled states.
- Support loading states where applicable.
- Provide clear action labels.
- Use appropriate semantic button types.
- Prevent accidental duplicate submissions during asynchronous actions.

Avoid creating multiple unrelated button styles.

### Forms and Inputs

Form components should:

- Have accessible labels.
- Display validation errors clearly.
- Support disabled and read-only states.
- Maintain consistent field spacing.
- Provide helpful validation feedback.
- Preserve entered values appropriately.
- Handle asynchronous submission states.

Use the application's established validation approach.

### Tables

Table components should support appropriate functionality such as:

- Consistent column alignment.
- Loading states.
- Empty states.
- Error states.
- Pagination.
- Sorting where required.
- Filtering where required.
- Responsive behaviour.
- Clear action columns.

Avoid duplicating table implementations across modules when shared functionality is possible.

### Cards

Cards should:

- Have consistent padding.
- Maintain predictable visual hierarchy.
- Use established border and surface treatments.
- Avoid unnecessary decorative elements.
- Support responsive layouts.

### Dialogs and Modals

Dialogs should:

- Have clear titles and descriptions.
- Provide explicit action buttons.
- Support appropriate dismissal behaviour.
- Handle loading and submission states.
- Prevent accidental destructive actions.
- Support keyboard navigation and focus management.

### Badges and Status Indicators

Use consistent semantic status variants.

Examples:

- Success.
- Warning.
- Error.
- Information.
- Neutral.

Never communicate important status information through colour alone.

### Navigation Components

Maintain consistent:

- Active states.
- Hover states.
- Icon sizing.
- Labels.
- Navigation hierarchy.
- Responsive behaviour.

## 7. Component States

Every interactive component must account for relevant states:

1. Default.
2. Hover.
3. Focus.
4. Active.
5. Disabled.
6. Loading.
7. Error.
8. Success.
9. Empty, where applicable.

Do not leave components visually broken during asynchronous operations.

## 8. Accessibility

Components must follow accessible implementation practices.

- Use semantic HTML.
- Associate form labels with their inputs.
- Provide accessible names for icon-only buttons.
- Maintain keyboard accessibility.
- Ensure visible focus indicators.
- Use appropriate ARIA attributes when necessary.
- Support screen readers.
- Avoid inaccessible custom interactions.
- Maintain sufficient contrast.

Prefer native HTML elements over custom implementations when they provide the required functionality.

## 9. Responsive Behaviour

Components must work across supported screen sizes.

- Avoid fixed widths that cause overflow.
- Use flexible layouts.
- Ensure forms remain usable on mobile.
- Adapt tables appropriately.
- Maintain accessible touch targets.
- Prevent content clipping.
- Test complex layouts at smaller breakpoints.

Responsive behaviour should be intentional rather than an afterthought.

## 10. State Management

Use the simplest appropriate state management approach.

- Local component state for isolated interactions.
- Existing global state management for shared application state.
- React Query for server-state management where established.
- Avoid duplicating server data unnecessarily.
- Keep state ownership clear.
- Avoid unnecessary prop drilling.
- Do not introduce new state libraries without justification.

## 11. API and Data Handling

Components should not become responsible for unnecessary backend concerns.

- Follow existing service and API patterns.
- Handle loading, success and error responses.
- Avoid embedding API endpoints throughout UI components.
- Reuse existing data types.
- Validate and handle missing data.
- Prevent stale or misleading UI states.
- Respect existing authentication and authorization workflows.

Backend permission checks must remain authoritative.

## 12. Performance

Build components with performance in mind.

- Avoid unnecessary re-renders.
- Avoid unnecessary effects.
- Use memoization only when it provides measurable or meaningful value.
- Avoid excessively large components.
- Lazy-load appropriate heavy features.
- Avoid unnecessary dependencies.
- Optimise expensive data presentation where necessary.

Do not introduce complexity through premature optimisation.

## 13. Error Handling

Components must handle unexpected situations gracefully.

- Display meaningful error messages.
- Avoid exposing internal server errors to end users.
- Provide retry mechanisms where appropriate.
- Preserve user input when possible.
- Prevent broken layouts when data is unavailable.
- Log technical errors through the established application logging approach.

## 14. Testing and Quality Assurance

Reusable and critical components should have appropriate tests.

Test:

- Rendering.
- User interactions.
- Prop variations.
- Validation.
- Loading states.
- Error states.
- Accessibility.
- Responsive behaviour where applicable.

Before considering a component complete:

- Check TypeScript errors.
- Check linting.
- Verify existing functionality.
- Test important user interactions.
- Confirm consistency with the design system.

## 15. Documentation

Document components when their behaviour or API is not self-explanatory.

Include:

- Component purpose.
- Expected props.
- Supported variants.
- Usage examples.
- Important behavioural considerations.

Avoid unnecessary documentation for trivial components.

## 16. AI Coding Agent Instructions

Claude Code, Codex and other coding agents must follow these rules when working on VAAD HCM:

1. Inspect existing components before creating new ones.
2. Read `DESIGN_PRINCIPLES.md`.
3. Read `DESIGN_SYSTEM.md`.
4. Follow this `COMPONENT_GUIDELINES.md`.
5. Respect existing application architecture.
6. Reuse established components and patterns.
7. Do not introduce duplicate UI systems.
8. Do not use `any` to bypass TypeScript errors.
9. Do not modify unrelated modules.
10. Do not remove existing functionality during UI improvements.
11. Do not introduce unnecessary dependencies.
12. Explain significant architectural decisions.
13. Update documentation when component standards change.
14. Run appropriate checks after implementation.

## 17. Maintenance Rules

This document should evolve alongside the application.

Update it when:

- Component architecture changes significantly.
- New shared component standards are introduced.
- Existing implementation conventions change.
- New accessibility or testing standards are adopted.
- Major reusable component patterns are established.

Do not modify this document for every individual component update or bug fix.

## Final Objective

Every component within VAAD HCM should contribute to a unified, maintainable and enterprise-grade application.

Prioritise reuse, clarity, accessibility, type safety and predictable behaviour.

Build components that can support the platform's future growth without introducing unnecessary complexity or technical debt.