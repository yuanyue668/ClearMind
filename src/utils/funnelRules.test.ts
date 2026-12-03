import test from 'node:test';
import assert from 'node:assert/strict';
import {
  assignTaskToNextSecondarySlot,
  assignTaskToSlot,
  classifyTaskQuadrant,
  clearTaskSlot,
  createTask,
  formatTimerMMSS,
  getLockInCandidates,
  resolveNextLockedTask,
  resolvePrimaryFocusTask,
} from './funnelRules';

test('createTask sets DROPPED for Q4 and ACTIVE for other quadrants', () => {
  const q1 = createTask('修复支付接口', 'Q1', 1000, 't1');
  const q4 = createTask('刷行业八卦', 'Q4', 1001, 't2');
  assert.equal(q1.status, 'ACTIVE');
  assert.equal(q4.status, 'DROPPED');
  assert.equal(q1.title, '修复支付接口');
});

test('classifyTaskQuadrant enforces Q4 auto-drop and clears slotRole when moved to Q3/Q4', () => {
  const base = [
    { ...createTask('关键接口修复', 'Q1', 1000, 't1'), slotRole: 'CORE_BLOCKER' as const },
    createTask('回复快递', 'UNASSIGNED', 1001, 't2'),
  ];

  const afterQ4 = classifyTaskQuadrant(base, 't1', 'Q4');
  assert.equal(afterQ4[0].quadrant, 'Q4');
  assert.equal(afterQ4[0].status, 'DROPPED');
  assert.equal(afterQ4[0].slotRole, null);

  // Moving back from Q4 to Q2 restores ACTIVE status
  const restored = classifyTaskQuadrant(afterQ4, 't1', 'Q2');
  assert.equal(restored[0].quadrant, 'Q2');
  assert.equal(restored[0].status, 'ACTIVE');
});

test('getLockInCandidates filters out Q3/Q4/completed and sorts Q1 strictly before Q2', () => {
  const tasks = [
    createTask('OKR 草案', 'Q2', 1000, 'q2_a'),
    createTask('快递确认', 'Q3', 1001, 'q3_a'),
    createTask('旧照片整理', 'Q4', 1002, 'q4_a'),
    createTask('支付接口修复', 'Q1', 1003, 'q1_a'),
    { ...createTask('已完成Q1', 'Q1', 1004, 'q1_done'), status: 'COMPLETED' as const },
    createTask('客户汇报PPT', 'Q1', 1005, 'q1_b'),
  ];

  const candidates = getLockInCandidates(tasks);
  assert.deepEqual(
    candidates.map((t) => t.id),
    ['q1_a', 'q1_b', 'q2_a']
  );
});

test('assignTaskToSlot enforces strict 1+2 slot uniqueness and swapping', () => {
  let tasks = [
    createTask('任务A', 'Q1', 1000, 'a'),
    createTask('任务B', 'Q1', 1001, 'b'),
    createTask('任务C', 'Q2', 1002, 'c'),
    createTask('任务D', 'Q3', 1003, 'd'),
  ];

  tasks = assignTaskToSlot(tasks, 'a', 'CORE_BLOCKER');
  assert.equal(tasks.find((t) => t.id === 'a')?.slotRole, 'CORE_BLOCKER');

  // Assigning B to CORE_BLOCKER vacates A
  tasks = assignTaskToSlot(tasks, 'b', 'CORE_BLOCKER');
  assert.equal(tasks.find((t) => t.id === 'b')?.slotRole, 'CORE_BLOCKER');
  assert.equal(tasks.find((t) => t.id === 'a')?.slotRole, null);

  // Q3 task cannot enter 1+2 slot
  tasks = assignTaskToSlot(tasks, 'd', 'SECONDARY_1');
  assert.equal(tasks.find((t) => t.id === 'd')?.slotRole, null);

  // Secondary convenience helper fills SECONDARY_1 then SECONDARY_2
  tasks = assignTaskToNextSecondarySlot(tasks, 'a');
  tasks = assignTaskToNextSecondarySlot(tasks, 'c');
  assert.equal(tasks.find((t) => t.id === 'a')?.slotRole, 'SECONDARY_1');
  assert.equal(tasks.find((t) => t.id === 'c')?.slotRole, 'SECONDARY_2');

  // Clear slot works cleanly
  tasks = clearTaskSlot(tasks, 'a');
  assert.equal(tasks.find((t) => t.id === 'a')?.slotRole, null);
});

test('resolvePrimaryFocusTask and resolveNextLockedTask prioritize CORE -> SEC1 -> SEC2', () => {
  const tasks = [
    { ...createTask('次要2', 'Q2', 1000, 's2'), slotRole: 'SECONDARY_2' as const },
    { ...createTask('核心卡点', 'Q1', 1001, 'core'), slotRole: 'CORE_BLOCKER' as const },
    { ...createTask('次要1', 'Q1', 1002, 's1'), slotRole: 'SECONDARY_1' as const },
  ];

  assert.equal(resolvePrimaryFocusTask(tasks)?.id, 'core');
  assert.equal(resolveNextLockedTask(tasks, 'core')?.id, 's1');
  assert.equal(resolveNextLockedTask(tasks, 's1')?.id, 'core');
});

test('formatTimerMMSS formats zero-padded timestamps accurately', () => {
  assert.equal(formatTimerMMSS(1500), '25:00');
  assert.equal(formatTimerMMSS(120), '02:00');
  assert.equal(formatTimerMMSS(65), '01:05');
  assert.equal(formatTimerMMSS(0), '00:00');
  assert.equal(formatTimerMMSS(-10), '00:00');
});

test('normalizeCloseBehavior defaults to HIDE_TO_TRAY and accepts QUIT', async () => {
  const { normalizeCloseBehavior } = await import('./storage');
  assert.equal(normalizeCloseBehavior('QUIT'), 'QUIT');
  assert.equal(normalizeCloseBehavior('HIDE_TO_TRAY'), 'HIDE_TO_TRAY');
  assert.equal(normalizeCloseBehavior(undefined), 'HIDE_TO_TRAY');
  assert.equal(normalizeCloseBehavior('INVALID'), 'HIDE_TO_TRAY');
});
