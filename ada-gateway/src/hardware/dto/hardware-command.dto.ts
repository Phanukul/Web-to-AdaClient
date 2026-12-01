// POS6 command shape, with runtime whitelist enforced in HardwareController.
export class HardwareCommandDto {
 action!: string;
 requestId!: string;
 terminalId?: string;
 data?: unknown;
}
