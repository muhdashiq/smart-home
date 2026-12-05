import { DurableObject } from 'cloudflare:workers';
import handler, { householdService } from './platform.js';

export class Household extends householdService(DurableObject) {}
export default handler;
