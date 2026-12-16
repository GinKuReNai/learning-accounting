import { readFileSync } from 'node:fs';

const tasks = JSON.parse(readFileSync(new URL('../tasks/backlog.json', import.meta.url), 'utf8'));
const byId = new Map(tasks.map((task) => [task.id, task]));
const groups = [
  {
    heading: '着手可能',
    filter: (task) => ['pending', 'ready'].includes(task.state)
      && task.dependsOn.every((id) => byId.get(id)?.state === 'approved'),
  },
  {
    heading: '進行中・再開確認',
    filter: (task) => !['pending', 'ready', 'approved'].includes(task.state),
  },
];
for (const { heading, filter } of groups) {
  console.log(heading);
  const matches = tasks.filter(filter);
  for (const task of matches) {
    console.log(`- ${task.id} (${task.state}) ${task.input}${task.failureReason ? ` / ${task.failureReason}` : ''}`);
  }
  if (!matches.length) console.log('- なし');
}
