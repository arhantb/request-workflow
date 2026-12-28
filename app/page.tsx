"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User, WorkRequest } from "@/lib/types";
import { users } from "@/lib/users";
import { isAction, transitions } from "@/lib/workflow";

async function requestApi<T>(userId: string, url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-user-id": userId },
  });
  const data = await response.json();
  if (!response.ok) {
    const details = Object.values(data.error.details ?? {}).flat().join(". ");
    throw new Error(details || data.error.message);
  }
  return data;
}

function RequestWorkspace({ user, onUserChange }: { user: User; onUserChange: (id: string) => void }) {
  const [requests, setRequests] = useState<WorkRequest[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const userId = user.id;

  useEffect(() => {
    const controller = new AbortController();
    requestApi<WorkRequest[]>(userId, "/api/requests", { signal: controller.signal })
      .then((items) => {
        if (!controller.signal.aborted) setRequests(items);
      })
      .catch((error: Error) => {
        if (!controller.signal.aborted) setError(error.message);
      });
    return () => controller.abort();
  }, [userId, loadAttempt]);

  async function save(url: string, body?: string) {
    setSaving(true);
    setError("");
    try {
      const saved = await requestApi<WorkRequest>(userId, url, { method: "POST", body });
      setRequests((items) => {
        if (items?.some((item) => item.id === saved.id)) {
          return items.map((item) => (item.id === saved.id ? saved : item));
        }
        return [...(items ?? []), saved];
      });
      return true;
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not save the request.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    if (await save("/api/requests", body)) form.reset();
  }

  function actionsFor(request: WorkRequest) {
    return Object.keys(transitions).filter(isAction).filter((action) => {
      const rule = transitions[action];
      return rule.role === user.role && rule.from.includes(request.status);
    });
  }

  return (
    <>
      <label className="user-switcher">
        Acting as
        <select value={userId} disabled={saving} onChange={(event) => onUserChange(event.target.value)}>
          {users.map((option) => (
            <option key={option.id} value={option.id}>
              {option.name} ({option.role.toLowerCase()})
            </option>
          ))}
        </select>
      </label>

      {user.role === "CREATOR" && (
        <form onSubmit={handleCreate}>
          <h2>New request</h2>
          <label>
            Title
            <input name="title" required minLength={3} maxLength={100} disabled={saving} />
          </label>
          <label>
            Description
            <textarea name="description" rows={3} required minLength={10} maxLength={1000} disabled={saving} />
          </label>
          <button className="primary" disabled={!requests || saving}>Save draft</button>
        </form>
      )}

      {error && <p className="error" role="alert">{error}</p>}
      {requests === null && !error && <p role="status">Loading requests…</p>}
      {requests === null && error && (
        <button onClick={() => {
          setError("");
          setLoadAttempt((attempt) => attempt + 1);
        }}>Retry</button>
      )}
      {requests?.length === 0 && <p>No requests to show.</p>}
      {requests?.map((request) => (
        <article key={request.id}>
          <div className="request-heading">
            <h2>{request.title}</h2>
            <span className="status" data-status={request.status}>{request.status}</span>
          </div>
          <p className="description">{request.description}</p>
          <div className="actions">
            {actionsFor(request).map((action) => (
              <button
                key={action}
                disabled={saving}
                onClick={() => save(`/api/requests/${request.id}/${action}`)}
              >
                {action}
              </button>
            ))}
          </div>
        </article>
      ))}
    </>
  );
}

export default function Home() {
  const [userId, setUserId] = useState(users[0].id);
  const user = users.find((option) => option.id === userId) ?? users[0];

  return (
    <main>
      <h1>Request Workflow</h1>
      <RequestWorkspace key={user.id} user={user} onUserChange={setUserId} />
    </main>
  );
}
