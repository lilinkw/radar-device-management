Before performing any implementation work, read:

- docs/PROJECT_CONTEXT.md
- docs/TECHNICAL_DESIGN.md
- docs/DESIGN_DIRECTION.md
- docs/UI_UX_SPECIFICATION.md, if available

This project uses a monorepo containing a React + Vite frontend and a Django backend.

Use shadcn/ui and Tailwind CSS for frontend implementation. Keep business logic, validation, inventory transactions and database operations in Django.

Inspect the existing repository structure and dependencies before creating or modifying files. Reuse the existing applications and conventions. Do not initialize duplicate frontend or backend projects.

PROJECT_CONTEXT.md is the authoritative business requirements baseline.

TECHNICAL_DESIGN.md version 0.2 supersedes earlier Bootstrap and Django template architecture proposals.

DESIGN_DIRECTION.md defines the visual design baseline.

Preserve all confirmed business rules, prioritize P0 requirements, and ensure the application works locally without internet access.

When changing API contracts, update the frontend types, backend implementation, tests and relevant documentation together.