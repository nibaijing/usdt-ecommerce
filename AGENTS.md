# AGENTS.md - Guide for Agentic Coding Assistants

This document provides comprehensive guidelines for agentic coding assistants working on the USDT E-commerce Platform. Follow these conventions to maintain code consistency and quality.

## Project Overview

This is a Next.js 14 e-commerce platform with TypeScript, supporting USDT cryptocurrency payments via ERC20 and TRC20 networks. The platform includes user authentication, product management, shopping cart, order processing, and payment monitoring.

## Build, Lint, and Development Commands

```bash
# Development server (hot reload)
npm run dev

# Production build
npm run build

# Start production server
npm start

# Lint code (ESLint + Next.js config)
npm run lint

# Type checking without emitting
npm run type-check

# Database commands
npm run db:generate    # Generate Prisma client
npm run db:push        # Push schema changes to database
npm run db:migrate     # Run database migrations
npm run db:studio      # Open Prisma Studio
```

## Single Test Execution

Currently no test framework is configured. When adding tests, use:
```bash
# For Jest (when added)
npm test -- --testNamePattern="specific test name"

# For Vitest (when added)
npm test -- specific-test-file.test.ts
```

## Project Structure and Patterns

### Directory Layout
```
src/
├── app/                 # Next.js App Router (API routes and pages)
│   ├── api/            # API endpoints
│   └── [pages]/        # App pages
├── components/         # Reusable React components
├── hooks/              # Custom React hooks
├── lib/                # Utility functions and services
├── types/              # TypeScript type definitions
└── utils/              # Helper utilities
```

### File Naming Conventions
- **Components**: PascalCase (e.g., `ProductCard.tsx`, `Layout.tsx`)
- **Files with hooks**: camelCase with `use` prefix (e.g., `useAuth.tsx`)
- **API Routes**: `route.ts` in appropriate directory structure
- **Lib files**: camelCase (e.g., `auth.ts`, `payment.ts`)
- **Types**: `index.ts` for main type definitions

## TypeScript Configuration

### Path Aliases (always use these)
```typescript
@/*           -> ./src/*
@/components/* -> ./src/components/*
@/lib/*       -> ./src/lib/*
@/types/*     -> ./src/types/*
@/hooks/*     -> ./src/hooks/*
@/store/*     -> ./src/store/*
@/utils/*     -> ./src/utils/*
```

### Strict Type Enforcement
- All files must have strict TypeScript typing
- Use interfaces for object shapes, enums for constants
- Never use `any` type - prefer `unknown` with proper type guards
- Always type API responses with `ApiResponse<T>` pattern

## Import Organization

### Import Order (follow strictly)
1. React/Next.js imports
2. External library imports (alphabetical)
3. Internal imports with path aliases (grouped by alias type)
4. Relative imports (sorted)
5. Type-only imports (use `import type`)

### Example Import Structure
```typescript
import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

import { prisma } from '@/lib/prisma';
import { User, LoginCredentials, AuthResponse } from '@/types';
import { AuthService } from '@/lib/auth';
```

## Code Style Guidelines

### Component Patterns
```typescript
// Functional components with proper typing
interface ComponentProps {
  title: string;
  onAction?: () => void;
}

export function ComponentName({ title, onAction }: ComponentProps) {
  // Component logic
  return <div>{title}</div>;
}
```

### API Route Pattern
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Validation
    if (!body.requiredField) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Field required' },
        { status: 400 }
      );
    }
    
    // Business logic
    const result = await someService.process(body);
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: result,
    });
  } catch (error) {
    console.error('Route error:', error);
    return NextResponse.json<ApiResponse>(
      { 
        success: false, 
        error: error instanceof Error ? error.message : 'Operation failed' 
      },
      { status: 500 }
    );
  }
}
```

### Service Class Pattern
```typescript
export class ServiceName {
  private static readonly CONSTANT = process.env.SOME_VAR || 'fallback';
  
  static async method(params: Type): Promise<ReturnType> {
    // Implementation
  }
  
  private static helperMethod() {
    // Private helper
  }
}
```

## Error Handling

### Standardized Error Response
```typescript
// API endpoints
return NextResponse.json<ApiResponse>(
  { 
    success: false, 
    error: error instanceof Error ? error.message : 'Operation failed',
    details: error instanceof Error ? error.stack : undefined
  },
  { status: appropriateHttpStatus }
);
```

### Error Types
- **400**: Validation errors, missing required fields
- **401**: Authentication/authorization errors
- **404**: Resource not found
- **500**: Server errors, unexpected exceptions

### Try-Catch Pattern
```typescript
try {
  const result = await riskyOperation();
  return result;
} catch (error) {
  console.error('Operation failed:', error);
  throw new Error('Descriptive error message');
}
```

## Database Patterns (Prisma)

### Standard CRUD Operations
```typescript
// Create
const user = await prisma.user.create({
  data: { /* fields */ },
  include: { /* relations */ }
});

// Read
const user = await prisma.user.findUnique({
  where: { id: userId },
  include: { /* relations */ }
});

// Update
const user = await prisma.user.update({
  where: { id: userId },
  data: { /* update fields */ }
});

// Delete
await prisma.user.delete({
  where: { id: userId }
});
```

### Relationship Handling
- Always use proper foreign key constraints
- Use `onDelete: Cascade` where appropriate
- Include relations when needed, but avoid over-fetching

## Security Practices

### Authentication & Authorization
```typescript
// Always verify tokens in protected routes
const token = request.cookies.get('auth-token')?.value;
if (!token) {
  return NextResponse.json<ApiResponse>(
    { success: false, error: 'Authentication required' },
    { status: 401 }
  );
}

const user = await AuthService.verifyToken(token);
if (!user) {
  return NextResponse.json<ApiResponse>(
    { success: false, error: 'Invalid token' },
    { status: 401 }
  );
}
```

### Input Validation
```typescript
// Email validation
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailRegex.test(email)) {
  return NextResponse.json<ApiResponse>(
    { success: false, error: 'Invalid email format' },
    { status: 400 }
  );
}
```

### Environment Variables
- Use `process.env.VARIABLE || 'fallback'` for non-sensitive defaults
- Never commit actual secrets to version control
- Use proper typing for environment variables

## Styling Guidelines

### Tailwind CSS Usage
- Use utility classes consistently
- Follow the color palette defined in `tailwind.config.js`
- Use responsive prefixes (`sm:`, `md:`, `lg:`) appropriately
- Prefer semantic color names (`primary-600`, `error-500`) over arbitrary values

### Component Styling
```typescript
// Use clsx for conditional classes
import clsx from 'clsx';

const buttonClass = clsx(
  'px-4 py-2 rounded-md font-medium transition-colors',
  {
    'bg-primary-600 text-white hover:bg-primary-700': variant === 'primary',
    'bg-gray-200 text-gray-900 hover:bg-gray-300': variant === 'secondary',
  }
);
```

## React Patterns

### Custom Hooks
```typescript
interface UseCustomHookReturn {
  value: Type;
  loading: boolean;
  error: string | null;
  actions: {
    updateValue: (newValue: Type) => void;
    reset: () => void;
  };
}

export function useCustomHook(): UseCustomHookReturn {
  // Implementation
}
```

### Context Usage
```typescript
// Create context with proper typing
const ContextName = createContext<ContextType | undefined>(undefined);

// Provider component
export function Provider({ children }: { children: ReactNode }) {
  // Provider logic
  return <ContextName.Provider value={value}>{children}</ContextName.Provider>;
}

// Custom hook for consuming context
export function useContextName(): ContextType {
  const context = useContext(ContextName);
  if (context === undefined) {
    throw new Error('useContextName must be used within Provider');
  }
  return context;
}
```

## Cryptocurrency Payment Specifics

### Payment Processing
```typescript
// Payment status monitoring
interface PaymentConfig {
  ethereum: {
    rpcUrl: string;
    privateKey: string;
    usdtContractAddress: string;
    minConfirmations: number;
  };
  tron: {
    rpcUrl: string;
    privateKey: string;
    usdtContractAddress: string;
    minConfirmations: number;
  };
  timeout: number; // minutes
  checkInterval: number; // seconds
}
```

### Network Types
- **ETHEREUM**: USDT ERC20 payments
- **TRON**: USDT TRC20 payments
- Always validate transaction confirmations
- Implement proper timeout handling

## Git and Commit Guidelines

### Commit Message Format
```
type(scope): description

feat(auth): add password reset functionality
fix(payment): resolve transaction hash validation
refactor(cart): optimize state management
docs(readme): update installation instructions
```

### Branch Naming
- `feature/description` for new features
- `fix/description` for bug fixes
- `refactor/description` for refactoring

## Performance Guidelines

### React Performance
- Use `React.memo()` for expensive components
- Implement proper dependency arrays in `useEffect`
- Use `useCallback` and `useMemo` for expensive computations
- Implement code splitting for large components

### Database Performance
- Use database indexes appropriately
- Implement pagination for large datasets
- Use `select` in Prisma queries to avoid over-fetching
- Implement proper caching strategies

## Testing Guidelines (when implemented)

### Test Structure
```typescript
describe('ServiceName', () => {
  describe('methodName', () => {
    it('should handle valid input correctly', () => {
      // Test implementation
    });
    
    it('should throw error for invalid input', () => {
      // Test implementation
    });
  });
});
```

## Environment Setup

### Required Environment Variables
```bash
DATABASE_URL=postgresql://...
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d

# Ethereum/ERC20
ETHEREUM_RPC_URL=...
ETHEREUM_PRIVATE_KEY=...
USDT_ERC20_CONTRACT=...

# Tron/TRC20
TRON_RPC_URL=...
TRON_PRIVATE_KEY=...
USDT_TRC20_CONTRACT=...
```

## Important Notes for Agents

1. **Never suppress TypeScript errors** - use proper typing
2. **Always handle async errors** with try-catch blocks
3. **Use path aliases consistently** - no relative imports where aliases exist
4. **Follow API response patterns** with `ApiResponse<T>`
5. **Validate all inputs** at API boundaries
6. **Use Prisma for all database operations** - no raw SQL
7. **Implement proper authentication** for protected routes
8. **Use environment variables** for configuration - no hardcoded secrets
9. **Follow the established patterns** for consistency across the codebase
10. **Always use HTTPS-only cookies** in production for sensitive data

This codebase follows Next.js 14 App Router patterns with TypeScript strict mode enabled. Maintain consistency with existing patterns and follow these guidelines for all new code.