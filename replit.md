# Product Selector Application

## Overview

This is a full-stack web application built to help users select and categorize educational courses and training products. The application provides an interactive UI for browsing a hierarchical product catalog, with AI-powered categorization capabilities through OpenAI's GPT-5 model. It integrates with HubSpot CRM to load and manage contact data, allowing users to associate product preferences with specific contacts.

The application follows a modern monorepo structure with a React frontend and Express backend, using TypeScript throughout for type safety.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack:**
- **Framework**: React 18 with TypeScript
- **Build Tool**: Vite with custom configuration for development and production builds
- **UI Framework**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS v4 with custom Swiss/clean corporate design system
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management
- **Forms**: React Hook Form with Zod validation through @hookform/resolvers

**Design System:**
The application uses a custom design system defined in `index.css` with a clean, corporate aesthetic featuring:
- Primary brand color: Vivid blue (HSL: 221 83% 53%)
- Typography: Inter for sans-serif, DM Sans for display text
- Consistent spacing and elevation patterns through custom Tailwind utilities
- Component variants for different states (default, outline, ghost, etc.)

**Component Organization:**
- Atomic design pattern with reusable UI components in `/client/src/components/ui/`
- Page components in `/client/src/pages/`
- Shared business logic through custom hooks in `/client/src/hooks/`
- Path aliases configured for clean imports (@/, @shared/, @assets/)

### Backend Architecture

**Technology Stack:**
- **Runtime**: Node.js with TypeScript (ESM modules)
- **Framework**: Express.js
- **Build Tool**: esbuild for production bundling
- **Development**: tsx for running TypeScript directly in development

**API Structure:**
The backend exposes a RESTful API with the following key endpoints:
- `POST /api/categorize` - AI-powered product categorization using OpenAI
- `GET /api/load-contact/:contactId` - HubSpot contact data retrieval

**Request Handling:**
- JSON body parsing with raw body capture for webhook verification
- Request/response logging middleware with duration tracking
- Error boundaries for graceful error handling

**Development Setup:**
- Vite middleware integration in development for HMR and React Fast Refresh
- Separate dev server on port 5000 for frontend
- Server-side rendering support through Vite's SSR capabilities

### Data Storage

**Database:**
- **ORM**: Drizzle ORM configured for PostgreSQL
- **Driver**: @neondatabase/serverless for serverless PostgreSQL connections
- **Schema Location**: `/shared/schema.ts` for sharing types between client and server
- **Migrations**: Drizzle Kit for schema migrations in `/migrations` directory

**Current Schema:**
- Users table with UUID primary keys, username, and password fields
- Schema validation using drizzle-zod for runtime type safety

**Storage Pattern:**
- Abstract `IStorage` interface defined in `server/storage.ts`
- In-memory implementation (`MemStorage`) for development/testing
- Designed for easy swapping to database-backed storage in production

**Rationale:**
The abstraction layer allows for rapid development with in-memory storage while maintaining a clear path to production database implementation. This pattern supports testing and reduces infrastructure dependencies during development.

### External Dependencies

**HubSpot CRM Integration:**
- **Package**: @hubspot/api-client v13.4.0
- **Purpose**: Contact data retrieval and synchronization
- **Authentication**: API key-based authentication via environment variable
- **Usage**: Loading contact properties including product preference categories (produkt_wunsch_kategorie_1/2/3)

**OpenAI Integration:**
- **Package**: openai (official SDK)
- **Model**: GPT-5 (released August 7, 2025)
- **Purpose**: AI-powered categorization of course/product requests
- **Implementation**: Chat completions API with system and user prompts
- **Response Format**: Structured JSON with proposedName, category, and subcategory fields
- **Authentication**: API key via environment variable (OPENAI_API_KEY)

**Database:**
- **Provider**: Neon (serverless PostgreSQL)
- **Connection**: Via DATABASE_URL environment variable
- **Dialect**: PostgreSQL with Drizzle ORM

**Build and Development Tools:**
- **Replit Plugins**: Development banner, runtime error overlay, and cartographer for enhanced DX
- **Code Quality**: TypeScript strict mode enabled across the entire codebase
- **CSS Processing**: Tailwind CSS with PostCSS and autoprefixer

**Product Hierarchy:**
- Shared product catalog defined in `/shared/products.ts`
- Multi-level category structure with icons, labels, and nested subcategories
- Categories include: Management & Agile, IT & Programming, Marketing & Social Media, Business & Finance, Languages, Design & Creativity, HR & Soft Skills, Technical Skills
- Used for both navigation and AI categorization context

**Environment Variables Required:**
- `DATABASE_URL` - PostgreSQL connection string
- `OPENAI_API_KEY` - OpenAI API authentication
- `HUBSPOT_API_KEY` - HubSpot CRM API authentication
- `NODE_ENV` - Environment mode (development/production)