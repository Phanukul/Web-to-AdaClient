import { readFileSync } from 'node:fs';
import path from 'node:path';
export interface WorkshopConfig {
 Hardware: { PrinterName: string }; TerminalId?: string;
 Gateway: { Token: string; BindAddress: string; Port: number };
}
export const workspace = process.env.WORKSHOP_ROOT || path.resolve(__dirname, '../..');
export const configPath = process.env.WORKSHOP_CONFIG || path.join(workspace, 'hardware-config.json');
export const dataDir = process.env.WORKSHOP_DATA || path.join(process.env.LOCALAPPDATA || workspace, 'Pos6HardwareWorkshop');
export function readConfig(): WorkshopConfig { return JSON.parse(readFileSync(configPath, 'utf8').replace(/^\uFEFF/, '')); }
