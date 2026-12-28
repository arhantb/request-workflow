import { describe, expect, it } from "vitest";
import { changeStatus, createRequest, getRequest, listRequests } from "../lib/requests";
import { users } from "../lib/users";

const [creator, otherCreator, reviewer] = users;
const input = { title: "New laptop", description: "Replace the current laptop" };

describe("request access", () => {
  it("restricts draft creation to creators", () => {
    expect(() => createRequest(reviewer, input)).toThrow(
      expect.objectContaining({ status: 403, code: "FORBIDDEN" }),
    );
  });

  it("restricts reads and changes by other creators", () => {
    const draft = createRequest(creator, input);
    expect(listRequests(otherCreator)).not.toContainEqual(draft);
    expect(() => getRequest(otherCreator, draft.id)).toThrow(
      expect.objectContaining({ status: 403, code: "FORBIDDEN" }),
    );
    expect(() => changeStatus(otherCreator, draft.id, "submit")).toThrow(
      expect.objectContaining({ status: 403, code: "FORBIDDEN" }),
    );
    expect(getRequest(creator, draft.id).status).toBe("DRAFT");
  });

  it("hides drafts from reviewers and exposes them after submission", () => {
    const draft = createRequest(creator, input);
    expect(listRequests(reviewer)).not.toContainEqual(draft);
    expect(() => getRequest(reviewer, draft.id)).toThrow(
      expect.objectContaining({ status: 404, code: "NOT_FOUND" }),
    );
    expect(() => changeStatus(reviewer, draft.id, "approve")).toThrow(
      expect.objectContaining({ status: 404, code: "NOT_FOUND" }),
    );
    const submitted = changeStatus(creator, draft.id, "submit");
    expect(listRequests(reviewer)).toContainEqual(submitted);
    expect(getRequest(reviewer, draft.id)).toEqual(submitted);
    expect(changeStatus(reviewer, draft.id, "reject").status).toBe("REJECTED");
    expect(changeStatus(creator, draft.id, "cancel").status).toBe("CANCELLED");
  });
});
