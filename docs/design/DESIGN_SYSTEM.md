# DESIGN_SYSTEM.md — Creation and Maintenance Instructions

You are working on the VAAD Human Capital Management (HCM) Platform.

Your responsibility is to establish and maintain a comprehensive, production-ready design system that serves as the single source of truth for the application's visual identity, UI components, layout patterns, and user experience stansdards.

## 1. Initial Assessment

Before creating or modifying the document:

- Inspect the existing frontend architecture.
- Review the current styling configuration, including Tailwind CSS.
- Inspect existing reusable components and shadcn/ui implementations.
- Examine existing pages, dashboards, forms, tables, navigation and modals.
- Identify existing brand colours, typography, spacing and visual patterns.
- Identify inconsistencies across modules.
- Do not assume a design standard without verifying it in the codebase.

Preserve existing working functionality and established conventions unless there is a clear reason to improve them.

## 2. Document Structure

Create a comprehensive `DESIGN_SYSTEM.md` containing:

### Brand Identity
- VAAD HCM visual identity.
- Primary brand colour: #1078A9.
- Secondary and supporting colours.
- Logo usage and brand consistency.

### Typography
- Font families.
- Heading hierarchy.
- Body text.
- Font sizes, weights and line heights.

### Colour System
- Primary and secondary colours.
- Background and surface colours.
- Text hierarchy.
- Border colours.
- Semantic colours for success, warning, error and information.
- Light and dark theme considerations, where supported.

### Spacing and Layout
- Spacing scale.
- Container widths.
- Grid systems.
- Page layouts.
- Sidebar and header dimensions.
- Responsive breakpoints.

### Component Standards
Document design rules and usage guidelines for:

- Buttons.
- Input fields.
- Select fields.
- Dropdowns.
- Cards.
- Tables.
- Dialogs and modals.
- Badges and status indicators.
- Tabs.
- Pagination.
- Tooltips.
- Alerts and notifications.
- Breadcrumbs.
- Search components.
- Date pickers.
- Form layouts.

### Navigation
- Sidebar structure.
- Navigation hierarchy.
- Active and inactive states.
- Role-based navigation.
- Mobile navigation behaviour.

### Interaction States
Every relevant component should account for:
- Default.
- Hover.
- Focus.
- Active.
- Disabled.
- Loading.
- Error.
- Success.

### Data Presentation
Establish consistent standards for:
- Employee information.
- Payroll figures.
- Attendance records.
- Leave balances.
- Performance assessments.
- Reports and analytics.
- Empty data states.

### Responsive Design
Define expected behaviour across desktop, tablet and mobile devices.

### Accessibility
Establish standards for:
- Colour contrast.
- Keyboard navigation.
- Focus visibility.
- Accessible form labels.
- Screen-reader considerations.
- Interactive element sizing.

## 3. Implementation Alignment

The document must reflect the actual implementation.

Where possible:

- Reference existing component names and file paths.
- Reference actual CSS variables and Tailwind tokens.
- Reuse existing shared components.
- Avoid introducing duplicate styling systems.
- Avoid unnecessary dependencies.
- Maintain consistency with the existing React, TypeScript, Tailwind CSS and shadcn/ui architecture.

Do not invent components, tokens or configurations that do not exist.

Clearly distinguish between:
1. Existing implemented standards.
2. Recommended standards that have not yet been implemented.

## 4. Maintenance Rules

Treat this document as a living design specification.

Whenever a future UI update introduces a new global design standard or modifies an existing one:

1. Review the existing design system.
2. Determine whether the change affects a shared design standard.
3. Update the relevant section of `DESIGN_SYSTEM.md`.
4. Ensure the documentation reflects the actual implementation.
5. Identify affected components or modules.
6. Preserve consistency across the application.

Do not update the document for every isolated page adjustment, bug fix or minor content change.

Do not silently introduce design deviations from established standards.

If a proposed UI change conflicts with the existing design system, identify the conflict and recommend the appropriate resolution.

## 5. Important Constraints

- Do not redesign the application as part of creating this document.
- Do not modify application functionality.
- Do not modify existing business logic.
- Do not remove existing components.
- Do not introduce unnecessary dependencies.
- Do not overwrite working styles without justification.
- Do not document assumptions as implemented facts.

## 6. Final Deliverables

After inspecting the codebase and creating the document:

1. Create or update the root-level `DESIGN_SYSTEM.md`.
2. Provide a summary of the existing design architecture.
3. Identify inconsistencies discovered during the audit.
4. List the actual design tokens and shared components.
5. Identify recommended improvements separately from existing standards.
6. Explain how future development should follow this document.

The objective is to establish a maintainable, consistent, accessible and enterprise-grade design system for the VAAD HCM Platform.