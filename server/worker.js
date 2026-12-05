import { DurableObject } from 'cloudflare:workers';
import handler, { householdService } from './platform.js';

// Export the class that declares the RPC methods directly.
export const Household = householdService(DurableObject);
export default handler;
