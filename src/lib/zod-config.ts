import { z } from 'zod';

// Zod compiles object schemas with `new Function`, which the Content Security
// Policy forbids. It reads this setting when a schema is created, so main.tsx
// imports this file before anything else.
z.config({ jitless: true });
