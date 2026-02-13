'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

type CadenceEditorPayload = {
  id?: string;
  name: string;
  steps: unknown[];
};

type EnrollmentCreateResponse = {
  id: string;
  cadenceId: string;
  contactEmail: string;
  workflowId: string;
};

type EnrollmentStateResponse = {
  id: string;
  cadenceId: string;
  contactEmail: string;
  currentStepIndex: number;
  status: 'RUNNING' | 'COMPLETED';
  stepsVersion: number;
  steps: unknown[];
};

const defaultCadenceJson = `{
  "name": "Welcome Flow",
  "steps": [
    { "id": "1", "type": "SEND_EMAIL", "subject": "Welcome", "body": "Hello there" },
    { "id": "2", "type": "WAIT", "seconds": 60 },
    { "id": "3", "type": "SEND_EMAIL", "subject": "Follow up", "body": "Checking in" }
  ]
}`;

const defaultUpdateStepsJson = `[
  { "id": "1", "type": "SEND_EMAIL", "subject": "Welcome UPDATED", "body": "New body" },
  { "id": "2", "type": "WAIT", "seconds": 30 },
  { "id": "3", "type": "SEND_EMAIL", "subject": "Follow up UPDATED", "body": "Updated follow up" }
]`;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseCadencePayload(input: string): CadenceEditorPayload {
  const parsed = JSON.parse(input) as unknown;
  if (!isObject(parsed) || typeof parsed.name !== 'string' || !Array.isArray(parsed.steps)) {
    throw new Error('Cadence JSON must contain a string "name" and an array "steps"');
  }
  return parsed as CadenceEditorPayload;
}

function parseStepsPayload(input: string): unknown[] {
  const parsed = JSON.parse(input) as unknown;
  if (!Array.isArray(parsed)) {
    throw new Error('Update payload must be a JSON array of steps');
  }
  return parsed;
}

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === 'string' && payload.trim().length > 0) return payload;
  if (isObject(payload)) {
    const message = payload.message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message) && message.length > 0) {
      return message.map((m) => String(m)).join(', ');
    }
  }
  return fallback;
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const raw = await res.text();
  let payload: unknown = {};
  if (raw) {
    try {
      payload = JSON.parse(raw) as unknown;
    } catch {
      payload = raw;
    }
  }
  if (!res.ok) {
    throw new Error(extractErrorMessage(payload, `${res.status} ${res.statusText}`));
  }
  return payload as T;
}

function Message({ text }: { text: string | null }) {
  if (!text) return null;
  const kind = text.startsWith('Error:') ? 'error' : 'success';
  return <p className={`message ${kind}`}>{text}</p>;
}

export default function Home() {
  const [cadenceJson, setCadenceJson] = useState(defaultCadenceJson);
  const [cadenceId, setCadenceId] = useState('');
  const [createResult, setCreateResult] = useState<string | null>(null);
  const [updateResult, setUpdateResult] = useState<string | null>(null);

  const [enrollCadenceId, setEnrollCadenceId] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [enrollmentId, setEnrollmentId] = useState('');
  const [enrollResult, setEnrollResult] = useState<string | null>(null);

  const [pollEnrollmentId, setPollEnrollmentId] = useState('');
  const [enrollmentState, setEnrollmentState] = useState<EnrollmentStateResponse | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const [polling, setPolling] = useState(false);

  const [updateStepsEnrollmentId, setUpdateStepsEnrollmentId] = useState('');
  const [updateStepsJson, setUpdateStepsJson] = useState(defaultUpdateStepsJson);
  const [updateCadenceResult, setUpdateCadenceResult] = useState<string | null>(null);

  const [isCreatingCadence, setIsCreatingCadence] = useState(false);
  const [isUpdatingCadence, setIsUpdatingCadence] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [isFetchingState, setIsFetchingState] = useState(false);
  const [isUpdatingInFlight, setIsUpdatingInFlight] = useState(false);

  const workflowStatus = enrollmentState?.status ?? null;

  const createCadence = useCallback(async () => {
    setCreateResult(null);
    setIsCreatingCadence(true);
    try {
      const payload = parseCadencePayload(cadenceJson);
      delete payload.id;
      const data = await requestJson<{ id: string }>(`${API_URL}/cadences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      setCadenceId(data.id);
      setEnrollCadenceId(data.id);
      setCreateResult(`Created: ${data.id}`);
    } catch (err) {
      setCreateResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsCreatingCadence(false);
    }
  }, [cadenceJson]);

  const updateCadence = useCallback(async () => {
    setUpdateResult(null);
    if (!cadenceId.trim()) {
      setUpdateResult('Error: Cadence ID is required to update');
      return;
    }
    setIsUpdatingCadence(true);
    try {
      const payload = parseCadencePayload(cadenceJson);
      await requestJson(`${API_URL}/cadences/${cadenceId.trim()}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: payload.name, steps: payload.steps }),
      });
      setUpdateResult('Updated');
    } catch (err) {
      setUpdateResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsUpdatingCadence(false);
    }
  }, [cadenceId, cadenceJson]);

  const enroll = useCallback(async () => {
    setEnrollResult(null);
    if (!enrollCadenceId.trim() || !contactEmail.trim()) {
      setEnrollResult('Error: Cadence ID and contact email are required');
      return;
    }
    setIsEnrolling(true);
    try {
      const data = await requestJson<EnrollmentCreateResponse>(`${API_URL}/enrollments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cadenceId: enrollCadenceId.trim(),
          contactEmail: contactEmail.trim(),
        }),
      });
      setEnrollmentId(data.id);
      setPollEnrollmentId(data.id);
      setUpdateStepsEnrollmentId(data.id);
      setEnrollResult(`Enrollment id: ${data.id}`);
    } catch (err) {
      setEnrollResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsEnrolling(false);
    }
  }, [contactEmail, enrollCadenceId]);

  const fetchEnrollmentState = useCallback(async () => {
    if (!pollEnrollmentId.trim()) {
      setPollError('Enrollment ID is required');
      return;
    }
    setIsFetchingState(true);
    setPollError(null);
    try {
      const data = await requestJson<EnrollmentStateResponse>(`${API_URL}/enrollments/${pollEnrollmentId.trim()}`);
      setEnrollmentState(data);
      if (data.status === 'COMPLETED') {
        setPolling(false);
      }
    } catch (err) {
      setPollError(err instanceof Error ? err.message : String(err));
      setEnrollmentState(null);
      setPolling(false);
    } finally {
      setIsFetchingState(false);
    }
  }, [pollEnrollmentId]);

  useEffect(() => {
    if (!polling || !pollEnrollmentId.trim()) return;
    fetchEnrollmentState();
    const timer = setInterval(fetchEnrollmentState, 3000);
    return () => clearInterval(timer);
  }, [fetchEnrollmentState, pollEnrollmentId, polling]);

  const updateCadenceInFlight = useCallback(async () => {
    setUpdateCadenceResult(null);
    if (!updateStepsEnrollmentId.trim()) {
      setUpdateCadenceResult('Error: Enrollment ID is required');
      return;
    }
    setIsUpdatingInFlight(true);
    try {
      const steps = parseStepsPayload(updateStepsJson);
      await requestJson(`${API_URL}/enrollments/${updateStepsEnrollmentId.trim()}/update-cadence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ steps }),
      });
      setUpdateCadenceResult('Signal sent');
    } catch (err) {
      setUpdateCadenceResult(`Error: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setIsUpdatingInFlight(false);
    }
  }, [updateStepsEnrollmentId, updateStepsJson]);

  const pollBadgeClass = useMemo(() => {
    if (workflowStatus !== 'COMPLETED') return 'badge';
    return 'badge completed';
  }, [workflowStatus]);

  return (
    <main>
      <h1 className="title">Email Cadence</h1>
      <p className="subtitle">Create cadences, enroll contacts, monitor workflow state, and update running workflows.</p>

      <div className="stack">
        <section className="card">
          <h2>Cadence (create / edit)</h2>
          <textarea value={cadenceJson} onChange={(e) => setCadenceJson(e.currentTarget.value)} rows={12} />
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" onClick={createCadence} disabled={isCreatingCadence}>
              {isCreatingCadence ? 'Creating...' : 'Create cadence'}
            </button>
            <span>Cadence ID for update:</span>
            <input
              value={cadenceId}
              onChange={(e) => setCadenceId(e.currentTarget.value)}
              placeholder="cad_xxx"
              style={{ width: 220 }}
            />
            <button type="button" onClick={updateCadence} disabled={isUpdatingCadence}>
              {isUpdatingCadence ? 'Updating...' : 'Update cadence'}
            </button>
          </div>
          <Message text={createResult} />
          <Message text={updateResult} />
        </section>

        <section className="card">
          <h2>Enroll contact</h2>
          <div className="row">
            <input
              value={enrollCadenceId}
              onChange={(e) => setEnrollCadenceId(e.currentTarget.value)}
              placeholder="Cadence ID"
              style={{ width: 240 }}
            />
            <input
              value={contactEmail}
              onChange={(e) => setContactEmail(e.currentTarget.value)}
              placeholder="Contact email"
              style={{ width: 260 }}
            />
            <button type="button" onClick={enroll} disabled={isEnrolling}>
              {isEnrolling ? 'Starting...' : 'Start workflow'}
            </button>
          </div>
          <Message text={enrollResult} />
          {enrollmentId ? <p className="muted">Last enrollment ID: {enrollmentId}</p> : null}
        </section>

        <section className="card">
          <h2>
            Enrollment state (poll)
            {workflowStatus ? <span className={pollBadgeClass}>{workflowStatus}</span> : null}
          </h2>
          <div className="row">
            <input
              value={pollEnrollmentId}
              onChange={(e) => setPollEnrollmentId(e.currentTarget.value)}
              placeholder="Enrollment ID"
              style={{ width: 260 }}
            />
            <button type="button" onClick={fetchEnrollmentState} disabled={isFetchingState}>
              {isFetchingState ? 'Loading...' : 'Fetch state'}
            </button>
            <label className="row" style={{ gap: 6 }}>
              <input type="checkbox" checked={polling} onChange={(e) => setPolling(e.currentTarget.checked)} />
              Poll every 3s
            </label>
          </div>
          {enrollmentState ? <pre className="state-pre">{JSON.stringify(enrollmentState, null, 2)}</pre> : null}
          <Message text={pollError ? `Error: ${pollError}` : null} />
        </section>

        <section className="card">
          <h2>Update cadence in flight</h2>
          <p className="muted">Use this while status is RUNNING. Sending updates to COMPLETED workflows will return 409.</p>
          <div className="row">
            <input
              value={updateStepsEnrollmentId}
              onChange={(e) => setUpdateStepsEnrollmentId(e.currentTarget.value)}
              placeholder="Enrollment ID"
              style={{ width: 260 }}
            />
          </div>
          <textarea value={updateStepsJson} onChange={(e) => setUpdateStepsJson(e.currentTarget.value)} rows={7} style={{ marginTop: 10 }} />
          <div className="row" style={{ marginTop: 10 }}>
            <button type="button" onClick={updateCadenceInFlight} disabled={isUpdatingInFlight}>
              {isUpdatingInFlight ? 'Sending...' : 'Send update-cadence signal'}
            </button>
          </div>
          <Message text={updateCadenceResult} />
        </section>
      </div>
    </main>
  );
}
