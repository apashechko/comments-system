import type { Comment } from './types';

const AUTHORS = ['Alina', 'Mark', 'Sofia', 'Diego', 'Yuki', 'Priya', 'Tom', 'Elena'];
const SNIPPETS = [
  'This is exactly what I was looking for.',
  'Not sure I agree, but interesting take.',
  'Can you share more details on this?',
  'Great point, hadn\'t thought of it that way.',
  'This changed my mind on the topic.',
];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function generateMockComments(topLevelCount = 500, maxRepliesPerComment = 8): Comment[] {
  const comments: Comment[] = [];
  const now = Date.now();

  for (let i = 0; i < topLevelCount; i++) {
    const id = `top-${i}`;
    const replyCount = Math.floor(Math.random() * maxRepliesPerComment);
    comments.push({
      id,
      parentId: null,
      author: randomFrom(AUTHORS),
      text: randomFrom(SNIPPETS),
      createdAt: now - Math.floor(Math.random() * 1_000_000),
      likes: Math.floor(Math.random() * 200),
      replyCount,
    });

    for (let j = 0; j < replyCount; j++) {
      comments.push({
        id: `${id}-reply-${j}`,
        parentId: id,
        author: randomFrom(AUTHORS),
        text: randomFrom(SNIPPETS),
        createdAt: now - Math.floor(Math.random() * 1_000_000),
        likes: Math.floor(Math.random() * 50),
        replyCount: 0,
      });
    }
  }

  return comments;
}
