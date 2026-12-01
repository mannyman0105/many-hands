// The only tools the model is offered. All are read-only; the Worker never accesses Firestore.

export const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'find_issues',
      description: 'Select the issues that best match a natural-language search. Read-only; return only ids from the supplied community data.',
      parameters: {
        type: 'object',
        properties: {
          issue_ids: { type: 'array', items: { type: 'string' }, maxItems: 100 },
        },
        required: ['issue_ids'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_members',
      description: 'Select community members relevant to a natural-language search. Read-only; return only ids from the supplied community data.',
      parameters: {
        type: 'object',
        properties: {
          member_ids: { type: 'array', items: { type: 'string' }, maxItems: 100 },
        },
        required: ['member_ids'],
        additionalProperties: false,
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'find_tasks',
      description: 'Look up tasks. Read-only.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Words to match in a task or issue title or description.' },
          scope: { type: 'string', enum: ['needs_someone', 'mine', 'all'], description: 'needs_someone = nobody holds it; mine = held by the member.' },
          status: { type: 'string', enum: ['todo', 'doing', 'done'] },
        },
        additionalProperties: false,
      },
    },
  },
];

export const TOOL_NAMES = new Set(TOOLS.map((t) => t.function.name));
