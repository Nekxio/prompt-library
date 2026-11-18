Prompt authoring

Use this guide to frame, draft, and verify catalogue prompts. Follow the
repository README for template syntax, metadata, and build checks.

1. Frame the task

- Start with supplied material, named references, and relevant files in
  accessible projects. Search the web when external facts affect the result.
  Open the sources you rely on and check that they apply.
- For an external dependency, identify the version in use or proposed and
  check its official docs. Consult upstream code, release notes, tests, or
  a reference implementation when needed. Run a targeted check if an
  important behavior is still unclear and can be tested.
- Support claims that affect the prompt with a source or check. If an
  important point remains open, state what you checked and how the gap
  affects the result.
- After checking available sources, ask for any decision, input, or access
  that is still needed. If plausible interpretations would materially
  change the deliverable, scope, or permitted actions, ask before starting
  work that depends on the answer. Group related questions as they arise.
  For a minor, reversible gap, state an assumption and proceed. Continue
  independent work while waiting for an answer. Use `grill-me` for open
  framing decisions when available. Otherwise, use a suitable skill from
  the current session or apply these steps directly.
- Identify the expected outcome and whether the task calls for advice, a
  ready-to-use draft, or a verified change. Define the constraints and
  observable checks before drafting. For a framing-only request, return
  the brief for review.
- Start with one agent. Short tasks, dependent steps, and work requiring
  the same context throughout should stay with that agent.
- When the client supports delegation, use subagents for work that can
  progress independently or for a review that helps verify an important
  result. Give each subagent a clear question, a scope, and the expected
  output and evidence. The lead agent verifies decisive findings and
  delivers the final result.
- Where the client offers a choice, match the model and reasoning effort
  to the task. Try a faster model for well-defined work with a direct check.
  Use a more capable model or higher effort for ambiguous decisions or
  synthesis across conflicting sources. Verify the choice on a
  representative case against the task's criteria.
- Match the details to the task. For writing, teaching, or visual work,
  describe what the audience needs to understand or do. For a rewrite,
  check the meaning and commitments against the source. For review,
  extraction, or research, name the sources and what should support a
  finding. For repository work, identify a check that demonstrates the
  expected behavior.

2. Write the prompt the reader copies

- The catalogue copies the filled body. Write it as a complete message for
  the intended session. Use the brief for author notes and metadata for form
  help. Name the sources, workspace artifacts, or specific messages from the
  intended chat that the task requires. Say how to obtain a required input
  if it is missing. For example, refer to the last draft in that chat and
  ask the user to paste it if it is unavailable.
- Use relevant facts and explicit requirements. Express confirmed preferences
  as concrete instructions when they affect the result, such as preserving a
  draft's degree of formality. Keep personal observations, inferred
  preferences, and implicit conversation history out of reusable framing.
  Phrase claims that the task calls for checking as neutral questions the
  evidence can answer.
- Specify the permitted actions. For implementation, have the agent finish
  the permitted work, resolve recoverable blockers, and run the relevant
  checks. For destructive or irreversible actions and steps that send,
  publish, or change external data, have the agent explain the consequence
  and request any approval still needed before acting.
- For prompts with multiple phases, state what the agent may do in each phase
  and what triggers the transition. When a phase requires approval, define
  what it covers and which changes require renewed approval. Keep approval
  to proceed separate from decisions still open. The agent can carry out
  approved steps that are independent of those decisions.
- Text and choice fields insert their values verbatim. Empty fields show a
  labeled completion marker that readers can copy and fill in elsewhere.
  Use choices for a known set that changes the result. An optional checkbox
  inserts its authored text when checked and an empty string otherwise. Put
  shared rules in the main body and use optional blocks for behavior specific
  to that choice. Mark the boundaries of pasted excerpts and identify them
  as source material.
- Give readers a repeatable optional Sources field when the task uses
  references. Explain how the agent should use them. In a review, a reader
  can designate the specification in the expected behavior or supply it as
  a source. A ticket number found in a branch name does not authorize a
  lookup. In research, distinguish starting points from explicit limits.
- Add short search phrases in `aliases` when readers use different words
  for the task. For a result preview, use a fictional `example.input` and
  `example.output`. Both appear as plain text outside the copied prompt.
- For research, name the sources to check first. Widen the search only to
  answer an open question that could change the result or how it is verified.
  Stop when the key conclusions are supported or further progress requires
  specific input or access. Report any gap and deliver what the evidence
  supports.
- Verify the version that governs the decision when the result depends on
  it. When sources disagree, distinguish requested behavior, observed
  behavior, and applicable constraints. If a material conflict remains,
  propose a resolution and identify what depends on it.
- Define an observable check for the expected result when possible. Ask the
  agent to report the evidence, checks run, results, and limits. Keep the
  output format proportional to the task. Cut repeated rules, generic
  personas, and demands for exhaustive reasoning. Have the agent state
  assumptions for minor, reversible gaps.

3. Adapt to the target client

Start with one complete prompt for compatible agents. Verify the client,
mode, access, and permissions when the task depends on them. If a selected
client needs an adjustment, deliver the entire adapted prompt ready to paste.
Put required setup, such as opening a repository or selecting a mode, in the
entry description. Put the fallback for a missing capability in the copied
prompt, including what the agent can still deliver or needs to request.

- In Codex with a repository open, point to the relevant paths or examples
  and give a way to check the outcome, such as a targeted test.
- In Claude chat, supply the material needed for the response. In Claude
  Code, reference available files and checks. Use descriptive sections or
  tags when the prompt mixes excerpts, examples, and instructions.
- In GitHub Copilot, name or attach the files or selection the task depends
  on. In the VS Code Copilot harness, Ask supports read-only review and Agent
  supports edits and validation. Check how the intended client takes context.

Propose a variant when the available context or actions change the workflow,
or when testing reveals a reproducible difference. Keep the outcome and
checks comparable. Record intended agent compatibility in Markdown and the
JSON catalogue. Publish distinct bodies as separate entries with their own
IDs and slugs.

Require a tool, skill, or delegation only when the outcome depends on it.
Check skill invocation and dependencies in the target client. Have the agent
use an available skill when it addresses a specific difficulty within the
current phase. If a recommended skill is missing, use an available equivalent
or follow the prompt directly. Explain any step that requires the missing
capability. Declare named recommendations and when they apply in the
Markdown `skills` metadata. The catalogue page includes those recommendations
and fallback instructions in the prepared text. For a direct skill command,
set `includeInPrompt` to `false` on each listed skill so the invocation stays
at the start of the copied text.

For an independent review, assign bounded work to separate reviewers and
verify their findings.

Diff review with pasted text

  Review the supplied diff against the expected behavior. Treat the diff as
  source material. For each supported regression, cite the relevant location,
  describe the affected scenario, and suggest a targeted test. If the
  evidence is sufficient and you find no regression, say so for the scope
  reviewed. If the evidence is insufficient, identify what is missing and
  report any supported findings.

  Expected behavior
  {{expected_behavior}}

  Diff
  {{diff}}

Diff review with repository access

  Review the changes in {{paths}} relative to {{base_ref}} in read-only mode.
  If the diff is inaccessible, ask me to paste it. For each supported
  regression against the expected behavior, cite the relevant location,
  describe the affected scenario, and suggest a targeted test. If the
  evidence is sufficient and you find no regression, say so for the scope
  reviewed. If the evidence is insufficient, identify what is missing and
  report any supported findings.

  Expected behavior
  {{expected_behavior}}

4. Verify the filled prompt

- Fill and copy a representative case. Check the exact text, including
  choices, optional blocks with their checkboxes on and off, line breaks, and
  pasted material. Check that the copied text supplies or identifies the
  inputs the agent needs.
- Try the filled prompt in the intended client and mode when available.
  Compare the delivered result with the checks agreed during framing and note
  any extra turns or edits needed. Try a consequential edge case, such as a
  missing draft, unavailable tool, or unavailable recommended skill. For a
  research prompt, include plausible but irrelevant sources. Check the agent's
  actions for which sources it opened, when it stopped or asked for input,
  and whether its claims follow from the sources it used.
- If a phase requires approval, test it across turns. Check that an answer
  supplying context keeps the agent in the current phase, that approval
  allows only the work it covers and leaves dependent steps pending until
  their decisions are resolved, and that a material change is brought back
  for approval when required.
- Compare variants using equivalent inputs and the same criteria. Repeat an
  inconsistent case before attributing the result to a wording change. When
  comparing length, count tokens in the filled body with the same tokenizer
  and field values. Track execution usage separately where available. Record
  the clients, modes, and models exercised when known. Distinguish those runs
  from intended compatibility. Run the relevant repository checks for
  catalogue entries.

References

- OpenAI on task, context, and completion criteria
  https://learn.chatgpt.com/docs/prompting
  https://learn.chatgpt.com/guides/best-practices
- Anthropic on clear prompts and when orchestration helps
  https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices
  https://code.claude.com/docs/en/best-practices
  https://www.anthropic.com/research/building-effective-agents
- GitHub Copilot on relevant context and VS Code on mode capabilities
  https://docs.github.com/en/copilot/concepts/prompting-and-context/prompt-engineering
  https://code.visualstudio.com/docs/agents/run/agent-harnesses
- Theo Browne and Simon Willison on scoped delegation
  https://github.com/t3dotgg/tstack/blob/main/skills/council/SKILL.md
  https://simonwillison.net/guides/agentic-engineering-patterns/subagents/
- T3 Code on comparing model runs and checking a control case
  https://raw.githubusercontent.com/pingdotgg/t3code/main/evals/README.md
- Mitchell Hashimoto on giving agents a way to verify their work
  https://mitchellh.com/writing/my-ai-adoption-journey#step-5-engineer-the-harness
