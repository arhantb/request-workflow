"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { User, WorkRequest } from "@/lib/types";
import { users } from "@/lib/users";
import type { CreateRequestInput } from "@/lib/validation";
import { isAction, transitions } from "@/lib/workflow";

type FieldErrors = Partial<Record<keyof CreateRequestInput, string>>;

const requestDate = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

class RequestApiError extends Error {
  constructor(message: string, readonly fields: FieldErrors) {
    super(message);
  }
}

async function requestApi<T>(userId: string, url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "x-user-id": userId },
  });
  const data = await response.json();
  if (!response.ok) {
    const { title, description, formErrors } = data.error.details ?? {};
    throw new RequestApiError(formErrors?.join(" ") || data.error.message, {
      title: title?.join(" "),
      description: description?.join(" "),
    });
  }
  return data;
}

function RequestWorkspace({ user, onUserChange }: { user: User; onUserChange: (id: string) => void }) {
  const [requests, setRequests] = useState<WorkRequest[] | null>(null);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [pending, setPending] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const isCreator = user.role === "CREATOR";
  const saving = pending !== null;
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
    setPending(url);
    setError("");
    setNotice("");
    try {
      const saved = await requestApi<WorkRequest>(userId, url, { method: "POST", body });
      setRequests((items) => {
        if (items?.some((item) => item.id === saved.id)) {
          return items.map((item) => (item.id === saved.id ? saved : item));
        }
        return [...(items ?? []), saved];
      });
      setNotice(saved.status === "DRAFT" ? "Draft saved." : `Request ${saved.status.toLowerCase()}.`);
      return true;
    } catch (error) {
      if (body !== undefined && error instanceof RequestApiError && (error.fields.title || error.fields.description)) {
        setFieldErrors(error.fields);
      } else {
        setError(error instanceof Error ? error.message : "Could not save the request.");
      }
      return false;
    } finally {
      setPending(null);
    }
  }

  async function handleCreate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = JSON.stringify(Object.fromEntries(new FormData(form)));
    setFieldErrors({});
    if (await save("/api/requests", body)) form.reset();
  }

  function clearFieldError(field: keyof CreateRequestInput) {
    if (fieldErrors[field]) setFieldErrors((previous) => ({ ...previous, [field]: undefined }));
  }

  function actionsFor(request: WorkRequest) {
    return Object.keys(transitions).filter(isAction).filter((action) => {
      const rule = transitions[action];
      return rule.role === user.role && rule.from.includes(request.status);
    });
  }

  return (
    <>
      <header className="masthead">
        <div className="shell masthead-inner">
          <span className="wordmark"><span className="wordmark-mark" aria-hidden="true" />Request desk</span>
          <label className="user-switcher">
            <span>Acting as</span>
            <select value={userId} disabled={saving} onChange={(event) => onUserChange(event.target.value)}>
              {users.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.name} ({option.role === "CREATOR" ? "Creator" : "Reviewer"})
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <main className="shell">
        <div className="page-heading">
          <h1>{isCreator ? "Your requests" : "Review desk"}</h1>
          <p>{isCreator ? "Save a draft, send it for review, and follow the decision." : "Review submitted requests and see past decisions."}</p>
        </div>

        <div className={isCreator ? "workspace" : "workspace reviewer-workspace"}>
          {isCreator && (
            <form className="draft-form" onSubmit={handleCreate} noValidate aria-labelledby="new-request-heading">
              <h2 id="new-request-heading">New request</h2>
              <div className="form-field">
                <label htmlFor="request-title">Title</label>
                <input
                  id="request-title"
                  name="title"
                  placeholder="e.g. Replace a laptop"
                  required
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.title)}
                  aria-describedby={fieldErrors.title ? "request-title-error" : undefined}
                  onChange={() => clearFieldError("title")}
                />
                {fieldErrors.title && <p id="request-title-error" className="error field-error" role="alert">{fieldErrors.title}</p>}
              </div>
              <div className="form-field">
                <label htmlFor="request-description">Description</label>
                <textarea
                  id="request-description"
                  name="description"
                  rows={5}
                  placeholder="What do you need and why?"
                  required
                  disabled={saving}
                  aria-invalid={Boolean(fieldErrors.description)}
                  aria-describedby={fieldErrors.description ? "request-description-error" : undefined}
                  onChange={() => clearFieldError("description")}
                />
                {fieldErrors.description && (
                  <p id="request-description-error" className="error field-error" role="alert">{fieldErrors.description}</p>
                )}
              </div>
              <button className="primary" disabled={!requests || saving}>
                {pending === "/api/requests" ? "Saving draft…" : "Save draft"}
              </button>
            </form>
          )}

          <section className="request-list" aria-labelledby="request-list-heading">
            <div className="list-heading">
              <h2 id="request-list-heading">{isCreator ? "Request history" : "Review queue"}</h2>
              {requests && <span className="request-count">{requests.length} {requests.length === 1 ? "request" : "requests"}</span>}
            </div>
            <div className="feedback" role="status">{notice}</div>
            {error && <p className="request-error" role="alert">{error}</p>}
            {requests === null && !error && <p className="list-state" role="status">Loading requests…</p>}
            {requests === null && error && (
              <button className="retry" onClick={() => {
                setError("");
                setLoadAttempt((attempt) => attempt + 1);
              }}>Try again</button>
            )}
            {requests?.length === 0 && (
              <div className="empty-state">
                <span className="empty-mark" aria-hidden="true" />
                <h3>{isCreator ? "A clean slate" : "No requests to review"}</h3>
                <p>{isCreator ? "Save your first draft to start a request." : "Requests appear here after a creator submits them."}</p>
              </div>
            )}
            {requests?.map((request) => (
              <article className="request-row" key={request.id}>
                <div className="request-heading">
                  <h3>{request.title}</h3>
                  <span className="status" data-status={request.status}>{request.status.toLowerCase()}</span>
                </div>
                <div className="request-meta">
                  {!isCreator && <span>{users.find((owner) => owner.id === request.createdBy)?.name ?? request.createdBy}</span>}
                  <time dateTime={request.createdAt}>{requestDate.format(new Date(request.createdAt))}</time>
                </div>
                <p className="description">{request.description}</p>
                <div className="actions">
                  {actionsFor(request).map((action) => {
                    const url = `/api/requests/${request.id}/${action}`;
                    return (
                      <button key={action} data-action={action} disabled={saving} onClick={() => save(url)}>
                        {pending === url ? "Working…" : action}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </section>
        </div>
      </main>
    </>
  );
}

export default function Home() {
  const [userId, setUserId] = useState(users[0].id);
  const user = users.find((option) => option.id === userId) ?? users[0];

  return <RequestWorkspace key={user.id} user={user} onUserChange={setUserId} />;
}
