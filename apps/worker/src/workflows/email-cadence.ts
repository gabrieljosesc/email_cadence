import { defineQuery, defineSignal, proxyActivities, setHandler, sleep } from '@temporalio/workflow';
import type { CadenceStep, MockEmailResult, WorkflowInput, WorkflowState } from '@repo/shared';

const updateCadenceSignal = defineSignal<[CadenceStep[]]>('updateCadence');
const getStateQuery = defineQuery<WorkflowState>('getState');

const activities = proxyActivities<{
  sendEmail(params: { subject: string; body: string; contactEmail: string }): Promise<MockEmailResult>;
}>({ startToCloseTimeout: '1 minute' });

export async function emailCadenceWorkflow(input: WorkflowInput): Promise<void> {
  const state: WorkflowState = {
    currentStepIndex: 0,
    stepsVersion: 1,
    status: 'RUNNING',
    steps: [...input.steps],
  };

  setHandler(updateCadenceSignal, (newSteps: CadenceStep[]) => {
    state.steps = newSteps;
    state.stepsVersion++;
    if (state.currentStepIndex >= newSteps.length) {
      state.status = 'COMPLETED';
    }
  });

  setHandler(getStateQuery, (): WorkflowState => {
    return {
      currentStepIndex: state.currentStepIndex,
      stepsVersion: state.stepsVersion,
      status: state.status,
      steps: [...state.steps],
    };
  });

  while (state.status === 'RUNNING') {
    if (state.currentStepIndex >= state.steps.length) {
      state.status = 'COMPLETED';
      break;
    }

    const step = state.steps[state.currentStepIndex];
    if (step.type === 'WAIT') {
      await sleep(step.seconds * 1000);
    } else if (step.type === 'SEND_EMAIL') {
      await activities.sendEmail({
        subject: step.subject,
        body: step.body,
        contactEmail: input.contactEmail,
      });
    }

    state.currentStepIndex++;
    if (state.currentStepIndex >= state.steps.length) {
      state.status = 'COMPLETED';
    }
  }
}
