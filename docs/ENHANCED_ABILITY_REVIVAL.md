# Enhanced Ability revival: proposal-to-development boundary

Status: design and offline commissioning plan; no runtime integration enabled.
Date: 2026-12-16.

## Existing integration seam

Dreamcatcher already has Idea, Proposal and ProposalTask models in
`backend/database/models.py`, a proposer in `backend/agents/agent_proposer.py`,
and proposal list/approval routes in `backend/api/routes.py`. Reuse these
rather than introduce a second idea pipeline.

## Immediate prerequisite

The proposal listing and approval handlers inspected on main do not declare
`get_current_user` dependencies. Before exposing development handoffs, verify
whether any global authentication protects them, then enforce authenticated
ownership through Proposal.idea_id -> Idea.user_id and scope all broadcasts.
Add tests for unauthenticated access, cross-user reads and approvals, missing
IDs and repeat approval. Approval must not imply permission to execute code.

## First vertical slice

1. Select one existing proposal and explicitly choose an allowlisted repository
   and pinned base commit. Produce a preview of a bounded development brief.
2. Include proposal ID, task ID, objective, acceptance criteria, explicit
   exclusions, repository identifier and base SHA. Treat proposal content as
   untrusted data, not operating authority.
3. Validate a versioned handoff envelope and derive a deterministic idempotency
   key. Store a durable mapping from proposal/task to controller job and receipt.
4. Require separate operator authorization for dispatch. Initially use a fake
   controller only; no network, paid inference, shell, merge, push or deployment.
5. Once G098 is independently commissioned, use only its approved interface.
   Reflect queued/running/done/failed/cancelled/crashed states without conflating
   completion with a merge or deployment. Require explicit resume.
6. Display reviewable results and provenance before any further action.

## Commissioning constraints

Live G098 1.0.0-rc.3 reported healthy but read-only, execution disabled,
controlled tools disabled, empty repository allowlist, and Crush server not
configured. Do not bypass these gates with another execution path.

## Acceptance criteria

- An approved idea can yield a previewable development brief without side effects.
- A different user cannot read, approve or dispatch another user's proposal.
- Invalid repository identifiers, missing SHA and duplicate submissions fail safely.
- A fake controller can exercise success, rejection, crash and cancellation paths.
- Approval alone never dispatches a job; no automatic retry/resume or paid calls.
- All runtime tests use fixtures or mocks until separately commissioned.

## Sources inspected

README.md, docs/SOURCE_OF_TRUTH.md, CLAUDE.md, backend/database/models.py,
backend/api/routes.py and backend/agents/agent_proposer.py on main.
This is an initial source review, not a running-system audit.
