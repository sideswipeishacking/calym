import type { AuthConfig } from 'convex/server';
import { convexAuthProvider } from '@convex-dev/auth/server';

// accept the access tokens Convex Auth signs with this deployment's own key
export default {
  providers: [convexAuthProvider()],
} satisfies AuthConfig;
