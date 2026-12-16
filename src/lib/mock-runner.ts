import { gradeField, gradeJournal, mockDurationMs, type MockExam } from './mock-grading';

interface Attempt {
  deadline: number;
  submitted: boolean;
  expired: boolean;
  answers: Record<string, string>;
}

for (const root of document.querySelectorAll<HTMLElement>('[data-mock]')) {
  const exam = JSON.parse(root.dataset.mock!) as MockExam;
  const key = `accounting-mock-v1-${exam.year}-${exam.id}`;
  const form = root.querySelector<HTMLFormElement>('[data-mock-form]')!;
  const clock = root.querySelector<HTMLElement>('[data-clock]')!;
  const time = clock.querySelector<HTMLOutputElement>('output')!;
  const result = root.querySelector<HTMLElement>('[data-result]')!;
  const start = root.querySelector<HTMLButtonElement>('[data-start]')!;
  const reset = result.querySelector<HTMLButtonElement>('[data-reset]')!;
  const submit = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const inputs = Array.from(form.querySelectorAll('input'));
  const item = (id: string) => document.getElementById(id)!;
  const storageWarning = root.querySelector<HTMLElement>('[data-storage-warning]')!;
  const sectionLabels = { q1: '第1問', q2a: '第2問（1）', q2b: '第2問（2）', q3: '第3問' };

  let attempt: Attempt | undefined;
  let timer: number | undefined;
  try {
    const saved = sessionStorage.getItem(key);
    if (saved) {
      const candidate = JSON.parse(saved) as Attempt;
      if (Number.isFinite(candidate.deadline) && typeof candidate.submitted === 'boolean' &&
          candidate.answers && typeof candidate.answers === 'object') attempt = candidate;
    }
  } catch {
    storageWarning.hidden = false;
  }
  const save = () => {
    try {
      if (attempt) sessionStorage.setItem(key, JSON.stringify(attempt));
      else sessionStorage.removeItem(key);
    } catch {
      storageWarning.hidden = false;
    }
  };

  function showResult(focus: boolean) {
    if (!attempt) return;
    window.clearInterval(timer);
    clock.hidden = true;
    submit.hidden = true;
    const values = attempt.answers;
    const sections = { q1: 0, q2a: 0, q2b: 0, q3: 0 };
    const errors = result.querySelector<HTMLElement>('[data-errors]')!;
    errors.replaceChildren();
    for (const input of inputs) input.readOnly = true;
    for (const question of exam.questions) {
      const node = item(question.id);
      const detail = node.querySelector<HTMLDetailsElement>('details')!;
      detail.hidden = false;
      let score = 0;
      let possible = 0;
      const mistakes = new Set<string>();
      if (question.journal) {
        const entry = (['debit', 'credit'] as const).flatMap((side) =>
          [0, 1, 2].map((row) => {
            const name = `${question.id}-${side}-${row}`;
            return { side, account: values[`${name}-account`] ?? '', amount: values[`${name}-amount`] ?? '' };
          }));
        const verdict = gradeJournal(entry, question.journal);
        possible = 3;
        if (verdict === '正解') score = 3;
        else mistakes.add(verdict);
      } else {
        const statuses = node.querySelectorAll('[data-field-result]');
        question.fields.forEach((field, row) => {
          const verdict = gradeField(values[`${question.id}-${row}`] ?? '', field);
          possible += field.points;
          statuses[row].textContent = ` ／ ${verdict}`;
          if (verdict === '正解') score += field.points;
          else mistakes.add(verdict);
        });
      }
      sections[question.section] += score;
      detail.querySelector('[data-question-score]')!.textContent = `（${score}/${possible}点）`;
      if (score !== possible) {
        const li = document.createElement('li');
        const questionLink = document.createElement('a');
        questionLink.href = `#${question.id}`;
        questionLink.textContent = question.section === 'q1'
          ? `第1問 仕訳 ${Number(question.id.split('-').at(-1))}`
          : sectionLabels[question.section];
        questionLink.addEventListener('click', () => { detail.open = true; });
        const lesson = (detail.querySelector<HTMLAnchorElement>('[data-review]')!).cloneNode(true);
        li.append(questionLink, `（${[...mistakes].join('・')}） ／ `, lesson);
        errors.append(li);
      }
    }
    const total = Object.values(sections).reduce((sum, points) => sum + points, 0);
    result.querySelector('[data-score]')!.textContent = `${attempt.expired ? '時間切れで提出しました。' : ''}${total} / 100点（70点の目安に${total >= 70 ? '到達' : '未到達'}）`;
    const sectionsList = result.querySelector('[data-section-scores]')!;
    sectionsList.replaceChildren(...Object.entries(sections).map(([section, points]) => {
      const li = document.createElement('li');
      li.textContent = `${sectionLabels[section as keyof typeof sections]} ${points}点`;
      return li;
    }));
    result.querySelector<HTMLElement>('[data-perfect]')!.hidden = errors.childElementCount > 0;
    result.hidden = false;
    if (focus) result.focus();
  }

  function finish(expired: boolean) {
    if (!attempt || attempt.submitted) return;
    attempt.submitted = true;
    attempt.expired = expired;
    save();
    showResult(true);
  }

  function tick() {
    if (!attempt || attempt.submitted) return;
    const remaining = Math.max(0, Math.ceil((attempt.deadline - Date.now()) / 1000));
    time.value = `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}`;
    if (remaining === 0) finish(true);
  }

  function continueAttempt() {
    if (!attempt) return;
    start.hidden = true;
    form.hidden = false;
    for (const input of inputs) input.value = attempt.answers[input.name] ?? '';
    if (attempt.submitted) {
      showResult(false);
    } else {
      clock.hidden = false;
      tick();
      if (!attempt.submitted) timer = window.setInterval(tick, 250);
    }
  }

  start.addEventListener('click', () => {
    if (attempt) return;
    attempt = { deadline: Date.now() + mockDurationMs, submitted: false, expired: false, answers: {} };
    save();
    continueAttempt();
    const linkedQuestion = exam.questions.find(({ id }) => location.hash === `#${id}`);
    if (linkedQuestion) item(linkedQuestion.id).querySelector('input')?.focus();
    else form.querySelector('a')?.focus();
  });
  form.addEventListener('input', (event) => {
    if (!attempt || attempt.submitted || !(event.target instanceof HTMLInputElement)) return;
    if (Date.now() >= attempt.deadline) {
      event.target.value = attempt.answers[event.target.name] ?? '';
      finish(true);
      return;
    }
    attempt.answers[event.target.name] = event.target.value;
    save();
  });
  form.addEventListener('submit', (event) => event.preventDefault());
  submit.addEventListener('click', () => finish(Boolean(attempt && Date.now() >= attempt.deadline)));
  reset.addEventListener('click', () => {
    attempt = undefined;
    save();
    form.reset();
    for (const input of inputs) input.readOnly = false;
    for (const detail of form.querySelectorAll('[data-explanation]')) {
      (detail as HTMLDetailsElement).open = false;
      (detail as HTMLDetailsElement).hidden = true;
    }
    submit.hidden = false;
    result.hidden = true;
    form.hidden = true;
    start.hidden = false;
    start.focus();
  });
  window.addEventListener('pageshow', tick);
  document.addEventListener('visibilitychange', tick);
  start.disabled = false;
  continueAttempt();
}
