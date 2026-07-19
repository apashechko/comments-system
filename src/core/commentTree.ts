import type { Comment, SortMode, ThreadLevelState } from './types';
import { ROOT_KEY } from './types';

export type CommentIndex = Map<string, Comment[]>;

export function buildCommentIndex(comments: Comment[]): CommentIndex {
  const index: CommentIndex = new Map();
  for (const comment of comments) {
    const key = comment.parentId ?? ROOT_KEY;
    const bucket = index.get(key);
    if (bucket) {
      bucket.push(comment);
    } else {
      index.set(key, [comment]);
    }
  }
  return index;
}

export function getChildren(index: CommentIndex, parentId: string | null): Comment[] {
  return index.get(parentId ?? ROOT_KEY) ?? [];
}

export function sortComments(comments: Comment[], mode: SortMode): Comment[] {
  const copy = [...comments];
  if (mode === 'newest') {
    return copy.sort((a, b) => b.createdAt - a.createdAt);
  }
  // popular
  return copy.sort((a, b) => b.likes - a.likes);
}

export function paginate<T>(items: T[], page: number, pageSize: number): T[] {
  const start = page * pageSize;
  return items.slice(start, start + pageSize);
}

/**
 * Returns the visible slice of comments for a given tree level,
 * applying that level's own sort mode and pagination independently.
 */
export function getVisibleLevel(
  index: CommentIndex,
  parentId: string | null,
  levelState: ThreadLevelState
): { visible: Comment[]; totalCount: number; hasMore: boolean } {
  const children = getChildren(index, parentId);
  const sorted = sortComments(children, levelState.sortMode);
  const visibleCount = (levelState.pagination.page + 1) * levelState.pagination.pageSize;
  const visible = sorted.slice(0, visibleCount);
  const hasMore = visible.length < sorted.length;
  return { visible, totalCount: sorted.length, hasMore };
}

export function levelKey(parentId: string | null): string {
  return parentId ?? ROOT_KEY;
}
