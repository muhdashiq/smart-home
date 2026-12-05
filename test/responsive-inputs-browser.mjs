import assert from 'node:assert/strict';

function inspectTaskForm(width) {
  const form = document.querySelector('input[name=title]').form;
  const issues = [];
  const formBox = form.getBoundingClientRect();
  if (document.documentElement.scrollWidth > width + 1) issues.push('page width ' + document.documentElement.scrollWidth);
  for (const control of form.querySelectorAll('input, select, button')) {
    if (!control.getClientRects().length) continue;
    control.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' });
    const box = control.getBoundingClientRect();
    const label = control.name || control.textContent;
    if (box.left < Math.max(0, formBox.left) - 1 || box.right > Math.min(width, formBox.right) + 1) {
      issues.push(label + ' extends outside the available form width');
    }
    const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    if (!control.contains(hit)) issues.push(label + ' is covered after scrolling');
  }
  return issues;
}

export async function testResponsiveInputs({ command, evaluate, waitFor, origin, click, fill }) {
  const until = (expression, label) => waitFor(() => evaluate(expression), label);
  const listTitle = 'W'.repeat(100);
  const taskTitle = 'Responsive' + 'X'.repeat(90);
  const setSize = (width, height) => command('Emulation.setDeviceMetricsOverride', {
    width, height, deviceScaleFactor: 1, mobile: true,
  });
  await setSize(320, 568);
  // The preceding Prepare journey leaves the disposable household unlocked.
  await command('Page.navigate', { url: origin + '/planner/#tasks' });
  await until("document.querySelector('#section-title')?.textContent === 'Tasks'", 'Companion task lists');
  await click('New list');
  await evaluate("document.querySelector('input[name=title]').focus()");
  await command('Input.insertText', { text: listTitle });
  await click('Create list');
  await until(`Array.from(document.querySelectorAll('option:checked')).some(o => o.textContent.includes(${JSON.stringify(listTitle)}))`, 'long saved list selection');
  await click('Add task');
  await until("document.activeElement.name === 'title'", 'new task focus');
  await command('Input.insertText', { text: taskTitle });
  const viewports = [[320, 568], [360, 640], [390, 330], [430, 820], [550, 700], [551, 700], [700, 480],
    [701, 480], [768, 1024], [799, 600], [800, 600], [801, 600], [844, 390], [1024, 768], [1440, 900]];
  for (const [width, height] of viewports) {
    await setSize(width, height);
    assert.deepEqual(await evaluate(`(${inspectTaskForm})(${width})`), [], 'Task editor at ' + width + '×' + height);
    assert.equal(await evaluate('document.activeElement.value'), taskTitle, 'Focused draft survived resize');
  }

  await setSize(320, 330);
  await fill('select[name=repeat]', 'monthly');
  await click('Save');
  await until("document.querySelector('form .planner-message')?.textContent.includes('due date')", 'visible task validation');
  assert.equal(await evaluate("document.querySelector('input[name=title]').value"), taskTitle);
  await fill('input[name=due]', '2030-01-15');
  await click('Save');
  const taskRow = `Array.from(document.querySelectorAll('.record-list li')).find(row => row.textContent.includes(${JSON.stringify(taskTitle)}))`;
  await until(`Boolean(${taskRow})`, 'saved long task name');
  assert.ok(await evaluate('document.documentElement.scrollWidth <= 321'), 'Saved name fits phone');
  await evaluate(`Array.from((${taskRow}).querySelectorAll('button')).find(b => b.textContent === 'Edit').click()`);
  await fill('input[name=title]', 'Discard this draft');
  await click('Cancel');
  await until(`Boolean(${taskRow}) && !document.querySelector('input[name=title]')`, 'cancel retained saved task');
  const saved = await evaluate("fetch('/api/household/planner').then(response => response.json()).then(state => state.tasks.map(task => task.title))");
  assert.ok(saved.includes(taskTitle));
  assert.ok(!saved.includes('Discard this draft'));
  console.log('Chrome passed focused draft resizing at 15 viewport sizes, short-height controls, long list selection, validation, save and cancel.');
}
