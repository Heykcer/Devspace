// Planning metadata lives in the existing project task JSON; legacy tasks remain valid.
export function planningFields(task) {
  const fields = {};
  if (Object.hasOwn(task, 'parentId')) fields.parentId = typeof task.parentId === 'string' ? task.parentId.slice(0, 64) : '';
  if (Object.hasOwn(task, 'dependsOn')) fields.dependsOn = Array.isArray(task.dependsOn) ? [...new Set(task.dependsOn.filter(x => typeof x === 'string' && x.length <= 64 && x))].slice(0, 200) : [];
  if (Object.hasOwn(task, 'kind')) fields.kind = task.kind === 'milestone' ? 'milestone' : 'task';
  if (Object.hasOwn(task, 'phase')) fields.phase = ['Discovery', 'Design', 'Implementation', 'Testing', 'Deployed'].includes(task.phase) ? task.phase : '';
  return fields;
}

// A task waits on its prerequisites; a parent waits on its children.
export function validateTaskGraph(tasks) {
  const byId = new Map(tasks.map(t => [t.id, t]));
  const edges = new Map(tasks.map(t => [t.id, [...(t.dependsOn || [])]]));
  for (const task of tasks) {
    for (const id of [task.parentId, ...(task.dependsOn || [])].filter(Boolean)) {
      if (!byId.has(id)) return 'Task relationships must reference tasks in this project.';
      if (id === task.id) return 'A task cannot reference itself.';
    }
    if (task.parentId) edges.get(task.parentId).push(task.id);
  }
  const visiting = new Set(), visited = new Set();
  function cycle(id) {
    if (visiting.has(id)) return true;
    if (visited.has(id)) return false;
    visiting.add(id);
    if (edges.get(id).some(cycle)) return true;
    visiting.delete(id); visited.add(id); return false;
  }
  return tasks.some(t => cycle(t.id)) ? 'Task relationships cannot create a circular dependency.' : '';
}

export function taskBlockers(task, tasks) {
  return tasks.filter(t => t.status !== 'Done' && ((task.dependsOn || []).includes(t.id) || t.parentId === task.id));
}
export function planningSummary(tasks, today = new Date().toISOString().slice(0, 10)) {
  const done = tasks.filter(t => t.status === 'Done').length;
  return { total: tasks.length, done, progress: tasks.length ? Math.round(done * 100 / tasks.length) : 0,
    blocked: tasks.filter(t => t.status !== 'Done' && taskBlockers(t, tasks).length).length,
    overdue: tasks.filter(t => t.status !== 'Done' && t.dueDate && t.dueDate < today).length,
    milestones: tasks.filter(t => t.kind === 'milestone') };
}

// Reject newly introduced blockers of completed tasks without breaking unrelated legacy data.
export function validateCompletion(before, after) {
  for (const task of after) {
    if (task.status !== 'Done') continue;
    const previous = before.find(t => t.id === task.id);
    const old = previous?.status === 'Done' ? taskBlockers(previous, before).map(t => t.id) : [];
    if (taskBlockers(task, after).some(t => !old.includes(t.id))) return `Complete prerequisites and subtasks before marking "${task.title}" done`;
  }
  return '';
}
