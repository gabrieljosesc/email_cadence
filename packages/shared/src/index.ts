// Cadence payload (required contract)
export type CadenceStepType = 'SEND_EMAIL' | 'WAIT';

export interface CadenceStepSendEmail {
  id: string;
  type: 'SEND_EMAIL';
  subject: string;
  body: string;
}

export interface CadenceStepWait {
  id: string;
  type: 'WAIT';
  seconds: number;
}

export type CadenceStep = CadenceStepSendEmail | CadenceStepWait;

export interface Cadence {
  id: string;
  name: string;
  steps: CadenceStep[];
}

export interface CreateCadenceDto {
  name: string;
  steps: CadenceStep[];
}

export type UpdateCadenceDto = CreateCadenceDto;

// Enrollment DTOs
export interface CreateEnrollmentDto {
  cadenceId: string;
  contactEmail: string;
}

export interface UpdateEnrollmentCadenceDto {
  steps: CadenceStep[];
}

// Workflow state (query result)
export type WorkflowStatus = 'RUNNING' | 'COMPLETED';

export interface WorkflowState {
  currentStepIndex: number;
  status: WorkflowStatus;
  stepsVersion: number;
  steps: CadenceStep[];
}

export interface WorkflowInput {
  enrollmentId: string;
  cadenceId: string;
  contactEmail: string;
  steps: CadenceStep[];
}

export interface EnrollmentResponse {
  id: string;
  cadenceId: string;
  contactEmail: string;
  workflowId: string;
}

export interface EnrollmentStateResponse extends WorkflowState {
  id: string;
  cadenceId: string;
  contactEmail: string;
}

// Mock email activity result
export interface MockEmailResult {
  success: true;
  messageId: string;
  timestamp: number;
}
