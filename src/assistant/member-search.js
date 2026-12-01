export function findMembers(args, ctx) {
  const ids = Array.isArray(args?.member_ids)
    ? new Set(args.member_ids.filter((id) => typeof id === 'string'))
    : new Set();
  const openTasks = new Map();
  for (const task of ctx.tasks) {
    if (task.assigneeId && task.status !== 'done') {
      openTasks.set(task.assigneeId, (openTasks.get(task.assigneeId) || 0) + 1);
    }
  }
  const members = ctx.members
    .filter((member) => ids.has(member.id))
    .map((member) => ({
      member_id: member.id,
      name: member.name,
      open_tasks: openTasks.get(member.id) || 0,
    }));
  return { count: members.length, members };
}
