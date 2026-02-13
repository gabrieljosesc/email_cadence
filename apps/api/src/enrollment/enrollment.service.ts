import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { WorkflowNotFoundError } from '@temporalio/client';
import type {
  CadenceStep,
  CreateEnrollmentDto,
  EnrollmentResponse,
  EnrollmentStateResponse,
  WorkflowState,
} from '@repo/shared';
import { v4 as uuidv4 } from 'uuid';
import { CadenceService } from '../cadence/cadence.service';
import { TemporalService } from './temporal.service';

const WORKFLOW_TYPE = 'emailCadenceWorkflow';

interface EnrollmentMeta {
  cadenceId: string;
  contactEmail: string;
}

@Injectable()
export class EnrollmentService {
  constructor(
    private readonly temporalService: TemporalService,
    private readonly config: ConfigService,
    private readonly cadenceService: CadenceService,
  ) {}

  private get taskQueue(): string {
    return this.config.get<string>('TEMPORAL_TASK_QUEUE', 'email-cadence');
  }

  private toWorkflowId(enrollmentId: string): string {
    return `enrollment-${enrollmentId}`;
  }

  private getMetaOrThrow(id: string): EnrollmentMeta {
    const meta = this.meta.get(id);
    if (!meta) throw new NotFoundException(`Enrollment ${id} not found`);
    return meta;
  }

  private readonly meta = new Map<string, EnrollmentMeta>();

  async create(dto: CreateEnrollmentDto): Promise<EnrollmentResponse> {
    const temporalClient = await this.temporalService.getClient();
    const cadence = this.cadenceService.findOne(dto.cadenceId);
    const id = uuidv4();
    const workflowId = this.toWorkflowId(id);

    await temporalClient.workflow.start(WORKFLOW_TYPE, {
      taskQueue: this.taskQueue,
      workflowId,
      args: [
        {
          enrollmentId: id,
          cadenceId: dto.cadenceId,
          contactEmail: dto.contactEmail,
          steps: cadence.steps,
        },
      ],
    });
    this.meta.set(id, { cadenceId: dto.cadenceId, contactEmail: dto.contactEmail });

    return {
      id,
      cadenceId: dto.cadenceId,
      contactEmail: dto.contactEmail,
      workflowId,
    };
  }

  async getState(id: string): Promise<EnrollmentStateResponse> {
    const temporalClient = await this.temporalService.getClient();
    const meta = this.getMetaOrThrow(id);

    const workflowId = this.toWorkflowId(id);
    const handle = temporalClient.workflow.getHandle(workflowId);

    let state: WorkflowState;
    try {
      state = await handle.query<WorkflowState>('getState');
    } catch (err) {
      if (err instanceof WorkflowNotFoundError) {
        throw new NotFoundException(`Workflow for enrollment ${id} not found or not yet started`);
      }
      throw err;
    }

    return {
      id,
      cadenceId: meta.cadenceId,
      contactEmail: meta.contactEmail,
      currentStepIndex: state.currentStepIndex,
      status: state.status,
      stepsVersion: state.stepsVersion,
      steps: state.steps,
    };
  }

  async updateCadence(id: string, steps: CadenceStep[]): Promise<void> {
    const temporalClient = await this.temporalService.getClient();
    this.getMetaOrThrow(id);

    const workflowId = this.toWorkflowId(id);
    const handle = temporalClient.workflow.getHandle(workflowId);
    try {
      await handle.signal('updateCadence', steps);
    } catch (err) {
      if (err instanceof WorkflowNotFoundError) {
        if (err.message.toLowerCase().includes('already completed')) {
          throw new ConflictException('Workflow already completed; cannot update cadence in flight');
        }
        throw new NotFoundException(`Workflow for enrollment ${id} not found`);
      }
      throw err;
    }
  }
}
