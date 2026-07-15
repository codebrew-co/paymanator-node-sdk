export { Paymanator, PaymanatorConfig } from './client';
export { Webhooks } from './webhooks';
export * from './types';
export * from './resources';

// Default export for convenient usage: import Paymanator from 'paymanator'
import { Paymanator } from './client';
export default Paymanator;
