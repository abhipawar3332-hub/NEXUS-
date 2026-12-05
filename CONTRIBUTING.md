# Contributing to NEXUS

Thank you for your interest in contributing to NEXUS! Please follow these guidelines:

1. **Monorepo Workspaces**: Use npm workspaces for all dependency management (`install_applet_package`).
2. **Code Quality**: Ensure all code passes `npm run build`, `npm run lint`, and `npm test` without errors.
3. **Type Safety**: Maintain strict TypeScript compliance across all packages (`@nexus/shared`, `@nexus/database`, `@nexus/api`, `@nexus/web`).
4. **Security**: Never hardcode secrets or API keys. Use server-side environment variables.
