import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const source = readFileSync(new URL('./main.tsx', import.meta.url), 'utf8');

function proposalReview(): string {
  const start = source.indexOf('<div className="proposal-review-box"');
  assert.notEqual(start, -1, 'proposal review box not found');
  return source.slice(start, source.indexOf('</div>', source.indexOf('proposal-actions', start)));
}

test('the authoring review presents the plan, editable source, and layered diff before acceptance', () => {
  const review = proposalReview();
  assert.match(review, /<pre>\{proposal\.plan\}<\/pre>/u);
  assert.match(review, /Editable Proposed Source/u);
  assert.match(review, /computeDiffLines\(draft\.generatedCode, proposal\.generatedCode\)/u);
  assert.match(review, /Approve proposal/u);
  assert.match(review, /Reject \/ Cancel/u);
});

test('the proposal review compares sandboxed before and after previews', () => {
  const review = proposalReview();
  assert.match(review, /Before \(current version\)/u);
  assert.match(review, /After \(proposed version\)/u);
  assert.match(review, /title="Current version preview"/u);
  assert.match(review, /title="Proposal preview"/u);
  const iframes = review.match(/<iframe[\s\S]*?\/>/gu) ?? [];
  assert.equal(iframes.length, 2);
  for (const iframe of iframes) {
    assert.match(iframe, /sandbox="allow-scripts"/u);
    assert.doesNotMatch(iframe, /allow-same-origin/u);
  }
});

test('generation honors scope, profile, persona, and context selectors in the authoring form', () => {
  assert.match(source, /Refinement scope/u);
  assert.match(source, /<option value="combined">Visual & Audio \(Combined\)<\/option>/u);
  assert.match(source, /profiles\.filter\(\(profile\) => profile\.enabled\)/u);
  assert.match(source, /scope: draft\.refineScope,/u);
  assert.match(source, /profileId: draft\.profileId,/u);
  assert.match(source, /personaId: draft\.personaId,/u);
});

test('acceptance is atomic with stale-base handling and rejection preserves drafts', () => {
  assert.match(source, /Stale base version conflict: the artwork has been modified since this proposal was created/u);
  assert.match(source, /Proposal rejected\. Active version was not changed\./u);
  assert.match(source, /isDraftAttempt && <span className="badge">draft attempt<\/span>/u);
  assert.match(source, /Load into editor/u);
});

test('a CSRF token rotation does not wipe the in-flight proposal review', () => {
  const reset = source.match(/useEffect\(\(\) => \{\s*\n\s*setMessage\(''\);\s*\n\s*setProposal\(null\);[\s\S]*?\}, \[piece\?\.id\]\);/u);
  assert.notEqual(reset, null, 'proposal reset must be keyed only to the piece identity');
  assert.ok(!reset![0].includes('csrfToken'), 'the reset effect must not depend on csrfToken');
  const templateEffect = source.match(/fetch\('\/api\/admin\/pieces\/templates'[\s\S]*?\}, \[csrfToken\]\);/u);
  assert.notEqual(templateEffect, null, 'template loading still refreshes with the CSRF token');
});

test('acceptance records the prompt actually used to generate the proposal, not the live (possibly-reset) draft field', () => {
  assert.match(source, /setProposal\(\{\s*\n\s*plan: body\.plan \|\| 'Proposal generated\.',[\s\S]*?prompt: draft\.prompt,\s*\n\s*\}\);/u);
  assert.match(source, /structuredSpec: \{[\s\S]*?\},\s*\n\s*prompt: agentInstruction,\s*\n\s*\}\);/u);
  assert.match(source, /prompt: proposal\.prompt \|\| draft\.prompt \|\| agentInstruction \|\| 'Agentic edit',/u);
});

function acceptProposalBody(): string {
  const start = source.indexOf('async function acceptProposal()');
  assert.notEqual(start, -1, 'acceptProposal not found');
  return source.slice(start, source.indexOf('\n  async function rejectProposal', start));
}

test('approving a proposal for a not-yet-created piece atomically creates the artwork instead of only staging local state', () => {
  const accept = acceptProposalBody();
  const elseBranch = accept.slice(accept.indexOf('} else {'));
  assert.match(elseBranch, /fetch\('\/api\/admin\/pieces\/create',/u, 'approval for a new piece must persist it, not merely fill in form state');
  assert.match(elseBranch, /htmlCode: proposal\.htmlCode,/u);
  assert.match(elseBranch, /cssCode: proposal\.cssCode,/u);
  assert.match(elseBranch, /generatedCode: proposal\.generatedCode,/u);
  assert.match(elseBranch, /onSaved\(\);/u);
  assert.doesNotMatch(elseBranch, /Save artwork to persist/u, 'approval must not require a second unprotected manual save to persist');
});

test('version history exposes an explicit restore action wired to the atomic set-current route', () => {
  assert.match(source, /async function restoreVersion\(pieceId: number, versionId: number\)/u);
  assert.match(source, /fetch\(`\/api\/admin\/pieces\/\$\{pieceId\}\/versions\/\$\{versionId\}\/set-current`,/u);
  const confirmIndex = source.indexOf('Restore this version');
  const buttonLabelIndex = source.indexOf('Restore this version', confirmIndex + 1);
  assert.notEqual(buttonLabelIndex, -1, 'restore button label not found in the version history list');
  const restoreButton = source.slice(buttonLabelIndex - 400, buttonLabelIndex + 40);
  assert.match(restoreButton, /!version\.isDraftAttempt/u, 'restore action should not be offered for private draft attempts');
});
