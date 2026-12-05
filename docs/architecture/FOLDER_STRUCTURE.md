# Folder Structure — NEXUS Monorepo

```
NEXUS/
│
├── apps/
│   ├── web/                     # Next.js frontend application (@nexus/web)
│   │   ├── public/              # Static assets and icons
│   │   └── src/
│   │       ├── app/             # Next.js App Router pages and layouts
│   │       ├── components/      # Reusable UI, layout, and common components
│   │       ├── features/        # Feature-specific components (auth, dashboard, workflows, executions, settings)
│   │       ├── hooks/           # Custom React hooks
│   │       ├── services/        # API client requests and service layers
│   │       ├── stores/          # Client-side state management
│   │       ├── lib/             # Utility libraries and helpers
│   │       ├── types/           # TypeScript interfaces and types
│   │       └── styles/          # Global styles and Tailwind configuration
│   │
│   └── api/                     # Express backend API application (@nexus/api)
│       └── src/
│           ├── config/          # Environment configuration
│           ├── modules/         # Modular backend domains (auth, users, workflows, executions, enquiries, integrations)
│           ├── middleware/      # Authentication, rate limiting, and error middleware
│           ├── routes/          # API route aggregators
│           ├── services/        # Cross-cutting backend services
│           ├── utils/           # Helper functions
│           ├── types/           # Backend TypeScript types
│           ├── app.ts           # Express application setup
│           └── server.ts        # HTTP server entry point
│
├── packages/
│   ├── shared/                  # Shared types, Zod schemas, and constants (@nexus/shared)
│   │   └── src/
│   │       ├── schemas/         # Zod validation schemas
│   │       ├── types/           # Shared TypeScript interfaces
│   │       └── constants/       # Shared constants
│   ├── database/                # Prisma client and database package (@nexus/database)
│   │   ├── prisma/              # Prisma schema, migrations, and seed scripts
│   │   └── src/                 # Database client exports
│   └── config/                  # Shared configuration packages
│
├── docs/                        # Comprehensive project documentation
│   ├── architecture/            # System architecture and folder structure
│   ├── database/                # Database schema and ERD documentation
│   ├── api/                     # REST API endpoint specifications
│   ├── development/             # Coding standards and development guides
│   └── setup/                   # Installation and environment setup
│
├── tests/                       # Automated test suites
│   ├── unit/                    # Unit tests for hashing and utilities
│   ├── integration/             # Integration tests for API routes
│   └── e2e/                     # End-to-end workflow verification tests
│
├── scripts/                     # Build, migration, and reporting scripts
├── .env.example                 # Example environment variables
├── .gitignore                   # Git exclusion rules
├── package.json                 # Root monorepo workspace configuration
├── README.md                    # Project overview and instructions
└── CONTRIBUTING.md              # Contribution guidelines
