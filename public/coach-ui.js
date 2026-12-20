// The coach renders source-backed learning material and explicit answer reveals.
// It never evaluates free-text answers or sends them to another service.
const html = (value, esc) => esc(value ?? '')
const list = (items, esc, ordered = false) =>
  '<' +
  (ordered ? 'ol' : 'ul') +
  ' class="coach-list">' +
  items.map((item) => '<li>' + html(item, esc) + '</li>').join('') +
  '</' +
  (ordered ? 'ol' : 'ul') +
  '>'
const section = (title, body, klass = '') => {
  const chapter = /^(\d+)\. (.+)$/.exec(title)
  return (
    '<section class="coach-section ' +
    klass +
    (chapter ? ' coach-chapter' : '') +
    '"' +
    (chapter
      ? ' id="lesson-section-' +
        chapter[1] +
        '" data-lesson-section="' +
        chapter[1] +
        '"'
      : '') +
    '><h3>' +
    (chapter
      ? '<span class="chapter-number">' +
        chapter[1].padStart(2, '0') +
        '</span><span>' +
        chapter[2] +
        '</span>'
      : title) +
    '</h3>' +
    body +
    '</section>'
  )
}
const lessonChapters = [
  'Obvious approach',
  'Recognize the pattern',
  'Solution subgoals',
  'Why it works',
  'Worked example',
  'Complexity and pitfalls',
  'Test yourself',
]
export function lessonOutlineView(extraClass = '') {
  return (
    '<div class="lesson-outline ' +
    extraClass +
    '" role="navigation" aria-label="Lesson contents"><h3>In this lesson</h3><div class="lesson-outline-list">' +
    lessonChapters
      .map(
        (title, index) =>
          '<button type="button" data-a="lessonJump:' +
          (index + 1) +
          '" data-chapter-link="' +
          (index + 1) +
          '"' +
          (index === 0 ? ' aria-current="location"' : '') +
          '><span>' +
          String(index + 1).padStart(2, '0') +
          '</span><strong>' +
          title +
          '</strong></button>',
      )
      .join('') +
    '</div></div>'
  )
}
const para = (value, esc) => '<p>' + html(value, esc) + '</p>'

export function hintsView({
  question,
  guide,
  depth,
  showHinglish,
  esc,
  btn,
  ic,
}) {
  const steps = guide.hints
    .map((hint, index) => {
      const revealed = index < depth,
        next = index === depth
      return (
        '<div class="hint-step ' +
        (revealed ? 'revealed' : next ? 'next' : 'locked') +
        '" data-hint="' +
        (index + 1) +
        '"><span class="hint-index">' +
        (revealed ? ic('Check', 16) : String(index + 1)) +
        '</span><div><h3>' +
        hint.title +
        '</h3>' +
        (revealed
          ? para(hint.text, esc)
          : next
            ? btn(
                'coachHint:' + (index + 1),
                'Reveal hint ' + (index + 1),
                'Lightbulb',
                'btn',
              )
            : '<p class="muted">Reveal the previous hint first.</p>') +
        '</div></div>'
      )
    })
    .join('')
  return (
    '<article class="coach-page hint-page"><div class="coach-intro"><span class="coach-eyebrow">GUIDED HINTS</span><h2>Let’s figure this out</h2><p>Start with the smallest clue and only reveal more when you get stuck. Try stating the next step before you open it.</p><blockquote>' +
    html(question[0], esc) +
    '</blockquote></div><div class="hint-progress" role="progressbar" aria-label="Hints revealed" aria-valuenow="' +
    depth +
    '" aria-valuemax="4" aria-valuemin="0">' +
    Array.from(
      { length: 4 },
      (_, i) => '<i class="' + (i < depth ? 'filled' : '') + '"></i>',
    ).join('') +
    '<span>' +
    depth +
    ' / 4</span></div><div class="hint-ladder">' +
    steps +
    '</div>' +
    (depth > 0
      ? '<div class="coach-language">' +
        btn(
          'hinglish',
          showHinglish ? 'Hide Hinglish explanation' : 'Explain in Hinglish',
          'MessageCircle',
          'btn',
        ) +
        (showHinglish
          ? '<blockquote>' + html(question[6], esc) + '</blockquote>'
          : '') +
        '</div>'
      : '') +
    (depth >= 4
      ? '<div class="coach-actions">' +
        btn('tab:Visualise', 'Walk through an example', 'Play', 'primary') +
        btn('tab:C++', 'See full solution', 'Code', 'btn') +
        '</div>'
      : '') +
    '</article>'
  )
}

export function explanationView({
  question,
  guide,
  esc,
  btn,
  related,
  concrete = '',
}) {
  const p = guide.profile
  return (
    '<article class="coach-page lesson-page"><div class="coach-intro"><span class="coach-eyebrow">' +
    html(question[9], esc) +
    '</span><h2>Understand the approach</h2><p>' +
    html(question[0], esc) +
    '</p></div>' +
    lessonOutlineView('lesson-outline-inline') +
    section(
      '1. Start with the obvious approach',
      para(question[1], esc) +
        '<div class="coach-callout"><strong>What can we improve?</strong>' +
        para(question[2], esc) +
        '</div>',
    ) +
    section(
      '2. Recognize the pattern',
      para(p.recognition, esc) +
        '<h4>Questions to ask yourself</h4>' +
        list(p.questions, esc) +
        '<h4>The key idea for this question</h4>' +
        para(question[3], esc),
    ) +
    section(
      '3. Break the solution into subgoals',
      list(guide.pseudo, esc, true) +
        '<h4>What to track</h4>' +
        para(p.state, esc),
    ) +
    section(
      '4. Why it works',
      para(guide.why, esc) +
        (guide.why !== question[3] ? para(question[3], esc) : '') +
        '<div class="coach-callout"><strong>Correctness check</strong>' +
        para(p.invariant, esc) +
        '</div>',
    ) +
    section(
      '5. Walk through an example',
      concrete +
        '<ol class="coach-trace-reference">' +
        question[8]
          .map(
            (step, i) =>
              '<li><small>' +
              (!i
                ? 'INPUT'
                : i === question[8].length - 1
                  ? 'RESULT'
                  : 'STEP ' + i) +
              '</small>' +
              para(step, esc) +
              '</li>',
          )
          .join('') +
        '</ol>' +
        (guide.example
          ? '<div class="coach-callout"><strong>Try this edge case</strong>' +
            para(guide.example, esc) +
            '</div>'
          : '') +
        btn('tab:Visualise', 'Open interactive walkthrough', 'Play', 'primary'),
    ) +
    section(
      '6. Complexity and pitfalls',
      '<div class="coach-complexity">' +
        para(question[5], esc) +
        '</div><h4>Common checks</h4>' +
        list(p.pitfalls, esc) +
        '<h4>Edge-case practice</h4>' +
        para(p.edge, esc),
    ) +
    section(
      '7. Test your understanding',
      para(p.transfer, esc) +
        '<div class="coach-actions">' +
        btn(
          'tab:Recall',
          'Pattern and interview practice',
          'Lightbulb',
          'primary',
        ) +
        btn('tab:C++', 'Read annotated C++', 'Code', 'btn') +
        '</div>' +
        related,
    ) +
    '</article>'
  )
}

export function solutionView({ question, guide, selected, esc, btn, hilite }) {
  const active =
    guide.annotations.find((item) => item.line === selected) ||
    guide.annotations[0]
  const lines = question[4]
    .split(/\r?\n/)
    .map(
      (line, index) =>
        '<span class="code-line ' +
        (active?.line === index + 1 ? 'code-active' : '') +
        '" data-code-line="' +
        (index + 1) +
        '"><span class="code-number" aria-hidden="true">' +
        (index + 1) +
        '</span><span>' +
        hilite(line || ' ') +
        '</span></span>',
    )
    .join('')
  const anchors = guide.annotations
    .map(
      (anchor) =>
        '<button type="button" data-a="coachLine:' +
        anchor.line +
        '" class="code-anchor ' +
        (anchor.line === active?.line ? 'selected' : '') +
        '"><span>Line ' +
        anchor.line +
        '</span><strong>' +
        html(anchor.title, esc) +
        '</strong></button>',
    )
    .join('')
  return (
    '<article class="coach-page solution-page"><div class="coach-intro"><span class="coach-eyebrow">C++17 REFERENCE</span><div class="between"><h2>Read the implementation</h2>' +
    '</div><p>Match the actual statements to the reasoning. Select a code checkpoint to highlight it.</p></div><div class="coach-actions">' +
    btn('tab:Lesson', 'Back to explanation', 'BookOpen', 'btn') +
    btn('tab:Visualise', 'Run through an example', 'Play', 'btn') +
    '</div><div class="code-window"><div class="code-window-header"><span><i aria-hidden="true"></i> solution.cpp</span>' +
    btn('copycode', 'Copy code', 'Copy', 'btn') +
    '</div><pre class="annotated-code"><code>' +
    lines +
    '</code></pre></div><div class="code-anchors" aria-label="Code checkpoints">' +
    anchors +
    '</div><div class="coach-callout code-explanation" id="code-explanation" aria-live="polite">' +
    (active
      ? '<strong>Line ' +
        active.line +
        ' · ' +
        html(active.title, esc) +
        '</strong><code>' +
        html(active.code, esc) +
        '</code>' +
        para(active.note, esc)
      : '') +
    '</div>' +
    section(
      'How this code solves the problem',
      para(guide.why, esc) +
        '<h4>Complexity</h4>' +
        para(question[5], esc) +
        '<h4>Review before submitting</h4>' +
        list(guide.profile.pitfalls, esc),
    ) +
    '</article>'
  )
}

export function recallView({
  question,
  guide,
  selected,
  followupOpen,
  esc,
  btn,
  ic,
}) {
  const p = guide.profile,
    choice = guide.choices.find((item) => item.key === selected),
    reveal = !!choice
  const options = guide.choices
    .map(
      (item, index) =>
        '<button class="recall-option ' +
        (selected === item.key ? 'selected' : '') +
        (reveal && item.key === 'correct' ? ' correct' : '') +
        '" data-a="coachChoice:' +
        html(item.key, esc) +
        '" aria-pressed="' +
        (selected === item.key) +
        '"><span class="recall-letter" aria-hidden="true">' +
        String.fromCharCode(65 + index) +
        '</span><span class="recall-label">' +
        html(item.label, esc) +
        '</span>' +
        (reveal && item.key === 'correct'
          ? ic('Check', 18)
          : selected === item.key
            ? ic('X', 18)
            : '') +
        '</button>',
    )
    .join('')
  return (
    '<article class="coach-page recall-page"><div class="coach-intro"><span class="coach-eyebrow">RETRIEVAL PRACTICE</span><h2>Explain it without the solution</h2>' +
    para(question[0], esc) +
    '</div>' +
    section(
      'Which approach fits this question?',
      '<p>Choose the technique you would use and explain your reasoning to yourself.</p><div class="recall-options">' +
        options +
        '</div>' +
        (reveal
          ? '<div class="coach-callout" aria-live="polite"><strong>' +
            (selected === 'correct'
              ? 'Correct technique'
              : 'Compare with the reference technique') +
            '</strong>' +
            para(question[9], esc) +
            para(guide.why, esc) +
            para(p.recognition, esc) +
            (selected !== 'correct'
              ? '<small>Revisit the hints to understand why this state is useful here.</small>'
              : '') +
            '</div>'
          : ''),
    ) +
    section(
      'Interview follow-up',
      para(question[7], esc) +
        btn(
          'coachFollowup',
          followupOpen ? 'Hide reference answer' : 'Reveal reference answer',
          'Eye',
          'btn',
        ) +
        (followupOpen
          ? '<div class="coach-callout"><strong>One way to reason about it</strong>' +
            para(guide.answer, esc) +
            '</div>'
          : ''),
    ) +
    section(
      'Transfer this pattern to a new constraint',
      para(p.transfer, esc) +
        '<p>Sketch a revised algorithm, its invariant and its complexity. Check one small counterexample before deciding whether your original approach still works.</p><div class="coach-actions">' +
        btn('tab:Notes', 'Write your reasoning', 'NotebookPen', 'btn') +
        btn('tab:Visualise', 'Try a dry run', 'Play', 'btn') +
        '</div>',
    ) +
    '</article>'
  )
}
