import { describe, it, expect } from 'vitest';
import { buildCommentIndex, getChildren, sortComments, paginate, getVisibleLevel } from './commentTree';
import type { Comment } from './types';
import { defaultLevelState } from './types';

function makeComment(overrides: Partial<Comment>): Comment {
  return {
    id: overrides.id ?? Math.random().toString(),
    parentId: null,
    author: 'user',
    text: 'text',
    createdAt: 0,
    likes: 0,
    replyCount: 0,
    ...overrides,
  };
}

describe('buildCommentIndex + getChildren', () => {
  it('returns top-level comments when parentId is null', () => {
    const comments = [
      makeComment({ id: '1', parentId: null }),
      makeComment({ id: '2', parentId: '1' }),
      makeComment({ id: '3', parentId: null }),
    ];
    const index = buildCommentIndex(comments);
    const result = getChildren(index, null);
    expect(result.map((c) => c.id)).toEqual(['1', '3']);
  });

  it('returns replies for a given parent independently of other branches', () => {
    const comments = [
      makeComment({ id: '1', parentId: null }),
      makeComment({ id: '2', parentId: '1' }),
      makeComment({ id: '3', parentId: '1' }),
      makeComment({ id: '4', parentId: 'other-parent' }),
    ];
    const index = buildCommentIndex(comments);
    const result = getChildren(index, '1');
    expect(result.map((c) => c.id)).toEqual(['2', '3']);
  });

  it('returns an empty array for a parent with no children', () => {
    const index = buildCommentIndex([makeComment({ id: '1', parentId: null })]);
    expect(getChildren(index, 'nonexistent')).toEqual([]);
  });
});

describe('sortComments', () => {
  const comments = [
    makeComment({ id: 'a', createdAt: 1, likes: 10 }),
    makeComment({ id: 'b', createdAt: 3, likes: 5 }),
    makeComment({ id: 'c', createdAt: 2, likes: 20 }),
  ];

  it('sorts by newest first', () => {
    expect(sortComments(comments, 'newest').map((c) => c.id)).toEqual(['b', 'c', 'a']);
  });

  it('sorts by popularity (likes) first', () => {
    expect(sortComments(comments, 'popular').map((c) => c.id)).toEqual(['c', 'a', 'b']);
  });

  it('does not mutate the original array', () => {
    const original = [...comments];
    sortComments(comments, 'newest');
    expect(comments).toEqual(original);
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 25 }, (_, i) => i);

  it('returns the first page correctly', () => {
    expect(paginate(items, 0, 10)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it('returns a partial last page', () => {
    expect(paginate(items, 2, 10)).toEqual([20, 21, 22, 23, 24]);
  });

  it('returns an empty array past the end', () => {
    expect(paginate(items, 5, 10)).toEqual([]);
  });
});

describe('getVisibleLevel', () => {
  it('applies independent sort + pagination per level (key architectural guarantee)', () => {
    const topLevel = Array.from({ length: 5 }, (_, i) =>
      makeComment({ id: `top-${i}`, parentId: null, createdAt: i, likes: i })
    );
    const replies = Array.from({ length: 5 }, (_, i) =>
      makeComment({ id: `reply-${i}`, parentId: 'top-0', createdAt: i, likes: 4 - i })
    );
    const index = buildCommentIndex([...topLevel, ...replies]);

    // Top level sorted by newest, page size 2
    const topResult = getVisibleLevel(index, null, {
      sortMode: 'newest',
      pagination: { page: 0, pageSize: 2 },
    });
    expect(topResult.visible.map((c) => c.id)).toEqual(['top-4', 'top-3']);
    expect(topResult.totalCount).toBe(5);
    expect(topResult.hasMore).toBe(true);

    // Replies to top-0 sorted by popularity, independent pagination
    const replyResult = getVisibleLevel(index, 'top-0', {
      sortMode: 'popular',
      pagination: { page: 0, pageSize: 3 },
    });
    expect(replyResult.visible.map((c) => c.id)).toEqual(['reply-0', 'reply-1', 'reply-2']);
    expect(replyResult.totalCount).toBe(5);
    expect(replyResult.hasMore).toBe(true);
  });

  it('uses default level state when nothing custom provided', () => {
    const index = buildCommentIndex([makeComment({ id: '1', parentId: null })]);
    const result = getVisibleLevel(index, null, defaultLevelState);
    expect(result.visible).toHaveLength(1);
  });

  it('accumulates previous pages instead of replacing them ("Load more" semantics)', () => {
    const topLevel = Array.from({ length: 5 }, (_, i) =>
      makeComment({ id: `top-${i}`, parentId: null, createdAt: i, likes: 0 })
    );
    const index = buildCommentIndex(topLevel);

    const page0 = getVisibleLevel(index, null, { sortMode: 'newest', pagination: { page: 0, pageSize: 2 } });
    expect(page0.visible.map((c) => c.id)).toEqual(['top-4', 'top-3']);

    // Loading "page 1" should grow the visible set to include page 0's items too
    const page1 = getVisibleLevel(index, null, { sortMode: 'newest', pagination: { page: 1, pageSize: 2 } });
    expect(page1.visible.map((c) => c.id)).toEqual(['top-4', 'top-3', 'top-2', 'top-1']);
    expect(page1.hasMore).toBe(true);

    const page2 = getVisibleLevel(index, null, { sortMode: 'newest', pagination: { page: 2, pageSize: 2 } });
    expect(page2.visible).toHaveLength(5);
    expect(page2.hasMore).toBe(false);
  });
});
