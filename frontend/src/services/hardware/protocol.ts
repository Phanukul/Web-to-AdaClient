export type HardwareAction = 'open_drawer' | 'print_ej' | 'print_ej_web';
export interface HardwareResult { status: 'submitted' | 'already_open' | 'rejected' | 'failed' | 'unknown'; message: string; }
export interface HardwareRequest { type: string; version: number; sessionId: string; requestId: string; action: HardwareAction; receipt?: unknown; }
export const VERSION = 1;
export const REQUEST = 'ADA_DEVICE_REQUEST';
export const RESULT = 'ADA_DEVICE_RESULT';
export const READY = 'ADA_DEVICE_READY';
export const ACTIONS: HardwareAction[] = ['open_drawer', 'print_ej', 'print_ej_web'];
export function isRequest(value: unknown, sessionId: string): value is HardwareRequest {
 if (!value || typeof value !== 'object') return false;
 const v=value as HardwareRequest;
 return v.type===REQUEST && v.version===VERSION && v.sessionId===sessionId && ACTIONS.includes(v.action) && typeof v.requestId==='string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(v.requestId);
}
export function fromFrame(event: MessageEvent, frameWindow: Window | null | undefined, origin: string) { return Boolean(frameWindow) && event.source===frameWindow && event.origin===origin; }
export function resultMessage(sessionId: string, requestId: string, result: HardwareResult) { return {type:RESULT,version:VERSION,sessionId,requestId,...result}; }
