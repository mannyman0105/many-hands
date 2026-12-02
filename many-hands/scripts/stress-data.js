const MEMBER_NAMES = [
  'Avery Morgan', 'Jordan Ellis', 'Taylor Brooks', 'Riley Bennett', 'Casey Rivera',
  'Morgan Price', 'Jamie Foster', 'Cameron Reed', 'Quinn Parker', 'Skyler James',
  'Drew Campbell', 'Rowan Mitchell', 'Reese Bailey', 'Finley Cooper', 'Emerson Gray',
  'Peyton Collins', 'Dakota Turner', 'Harper Kelly', 'Alexis Ward', 'Logan Murphy',
];

const PROJECTS = [
  'Riverside community garden', 'Maple Street food pantry', 'Northside youth tutoring',
  'Cedar Park cleanup', 'Eastview senior support', 'Hilltop library refresh',
  'Lakeside trail care', 'Oakwood winter drive', 'Downtown meal program',
  'West End after-school club', 'Pine Street accessibility project', 'Brookside clothing bank',
  'South Market community kitchen', 'Greenway tree planting', 'Harborview family resource fair',
  'Meadow Lane home repairs', 'Central district bike safety', 'Sunrise neighborhood clinic',
  'Willow Creek playground', 'Old Town arts workshops',
];

const PHASES = ['spring kickoff', 'summer program', 'fall renewal'];

const ISSUE_NEEDS = [
  'coordinate volunteer shifts and confirm the supply list',
  'prepare the site, welcome residents, and keep the sign-up roster current',
  'organize donated materials and make sure every station has a lead',
  'recruit a few more helpers and share clear arrival instructions',
  'finish setup, track attendance, and collect feedback from participants',
  'make the service accessible and arrange a reliable handoff for supplies',
];

const TASK_ACTIVITIES = [
  'Confirm volunteer availability', 'Prepare the supply checklist', 'Post the community notice',
  'Arrange the site walk-through', 'Sort incoming donations', 'Set up the welcome table',
  'Coordinate the first shift', 'Check accessibility and signage', 'Contact local partners',
  'Record attendance and feedback',
];

const TASK_DETAILS = [
  'Check in with the team lead and update the shared roster before the next planning meeting.',
  'Gather the needed materials, note any shortages, and leave the supplies ready for the next shift.',
  'Share the confirmed time and location with participants, then report any changes to the coordinator.',
  'Walk through the site with a volunteer and flag anything that needs attention before opening.',
  'Separate usable donations by type and record any items the site still needs.',
  'Lay out the sign-in sheet, name tags, and a map at the entrance before volunteers arrive.',
  'Assign opening duties and confirm who will cover breaks during the first shift.',
  'Check the entrance and restrooms for access barriers and put up clear directional signs.',
  'Call the partner organizations to confirm their delivery times and the on-site contact.',
  'Tally participants and write down two suggestions to review at the next meeting.',
];

const addDays = (date, days) => {
  const result = new Date(date);
  result.setUTCDate(result.getUTCDate() + days);
  return result;
};

const dayStamp = (date) => date.toISOString().slice(0, 10);

export function generateStressData(now = new Date()) {
  const anchor = new Date(now);
  anchor.setUTCHours(0, 0, 0, 0);

  const members = MEMBER_NAMES.map((name, index) => {
    const number = String(index + 1).padStart(2, '0');
    return {
      id: `stress_member_${number}`,
      name,
      email: `volunteer.${number}@example.test`,
      phone: `(989) 555-01${number}`,
      createdAt: addDays(anchor, -150 + index),
    };
  });

  const issues = Array.from({ length: 60 }, (_, index) => {
    const project = PROJECTS[index % PROJECTS.length];
    const phase = PHASES[Math.floor(index / PROJECTS.length)];
    const owner = members[index % members.length];
    return {
      id: `stress_issue_${String(index + 1).padStart(2, '0')}`,
      title: `${project}: ${phase}`,
      description: `The team is working to ${ISSUE_NEEDS[index % ISSUE_NEEDS.length]}. Coordinate with nearby partners, keep the plan practical for families and older residents, and share progress at the weekly check-in.`,
      status: index % 12 === 11 ? 'resolved' : index % 3 === 0 ? 'in_progress' : 'open',
      dueDate: dayStamp(addDays(anchor, (index % 25) - 8)),
      ownerId: owner.id,
      createdAt: addDays(anchor, -80 + (index % 60)),
    };
  });

  const tasks = [];
  members.forEach((member, memberIndex) => {
    for (let taskIndex = 0; taskIndex < 10; taskIndex += 1) {
      const issueIndex = (memberIndex * 3 + Math.floor(taskIndex / 2)) % issues.length;
      const issue = issues[issueIndex];
      const activityIndex = (memberIndex + taskIndex) % TASK_ACTIVITIES.length;
      const detailIndex = activityIndex;
      tasks.push({
        id: `stress_task_${String(tasks.length + 1).padStart(3, '0')}`,
        issueId: issue.id,
        title: `${TASK_ACTIVITIES[activityIndex]} — ${PROJECTS[issueIndex % PROJECTS.length]}`,
        description: TASK_DETAILS[detailIndex],
        status: taskIndex % 5 === 4 ? 'done' : taskIndex % 3 === 0 ? 'doing' : 'todo',
        assigneeId: member.id,
        dueDate: dayStamp(addDays(anchor, ((memberIndex + taskIndex) % 28) - 5)),
        createdBy: issue.ownerId,
        createdAt: addDays(issue.createdAt, 1 + taskIndex),
      });
    }
  });

  assertStressData({ members, issues, tasks });
  return { members, issues, tasks };
}

export function assertStressData({ members, issues, tasks }) {
  if (members.length < 20 || issues.length < 60 || tasks.length < 200) {
    throw new Error('Stress data must include at least 20 members, 60 issues, and 200 tasks.');
  }
  const memberIds = new Set(members.map(member => member.id));
  const allIssues = new Set(issues.map(issue => issue.id));
  if (issues.some(issue => !memberIds.has(issue.ownerId)) ||
      tasks.some(task => !allIssues.has(task.issueId) || !memberIds.has(task.assigneeId))) {
    throw new Error('A saved issue or task references a missing member or issue.');
  }
  for (const member of members) {
    const assigned = tasks.filter((task) => task.assigneeId === member.id);
    const issueIds = new Set(assigned.map((task) => task.issueId));
    if (assigned.length < 10 || issueIds.size < 5) {
      throw new Error(`${member.id} needs at least 10 tasks across 5 issues.`);
    }
  }
}
