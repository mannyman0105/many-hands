// Each example pairs the language volunteers might use with a community topic.
// Cosine similarity places both a query and an issue in this small topic space.
const topics = [
  'food pantry meal kitchen groceries hungry hunger feed feeding meals cooking cook dinner',
  'tutoring tutor homework students school education teaching learning kids youth after-school',
  'garden gardening tree planting plants grow vegetables seeds soil',
  'cleanup trash litter rubbish garbage cleaning trail park outdoors',
  'senior seniors elderly aging older companionship visits errands',
  'accessibility accessible wheelchair ramp mobility disability barriers',
  'clothing coats jackets warm winter clothes blankets',
  'repairs housing homes repair maintenance fixing buildings',
  'bike bicycle cycling helmet cyclist safety',
  'clinic healthcare medical health wellness screening',
  'library books reading literacy librarian',
  'arts art workshop painting crafts creativity',
];
const stop = new Set('a an the to of and or with is are in for on i me show find that want can help people which issues community volunteers near where like need needs'.split(' '));
const words = text => new Set((text.toLowerCase().match(/[a-z0-9]+/g) || []).filter(w => !stop.has(w)));
const examples = topics.map(words);
const overlap = (a, b) => [...a].filter(word => b.has(word)).length;
const vector = tokens => examples.map(example => overlap(tokens, example) / Math.sqrt(example.size));
const norm = values => Math.hypot(...values);

export function searchLocalIssues(query, issues) {
  const tokens = words(query);
  const q = vector(tokens);
  return issues.map(issue => {
    const title = words(issue.title || '');
    const body = words(issue.description || '');
    const topic = vector(title);
    const semantic = q.reduce((sum, value, i) => sum + value * topic[i], 0) /
      (norm(q) * norm(topic) || 1);
    const score = 2 * overlap(tokens, title) + overlap(tokens, body) / (body.size || 1) + semantic;
    return { id: issue.id, score };
  }).filter(hit => hit.score > 0).sort((a, b) => b.score - a.score).map(hit => hit.id);
}
