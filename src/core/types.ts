export interface Comment {
  id: string;
  parentId: string | null;
  author: string;
  text: string;
  createdAt: number;
  likes: number;
  replyCount: number;
}

export type SortMode = 'newest' | 'popular';

export interface PaginationState {
  page: number;
  pageSize: number;
}

export interface ThreadLevelState {
  sortMode: SortMode;
  pagination: PaginationState;
}

export type ThreadState = Record<string, ThreadLevelState>;

export const ROOT_KEY = 'root';

export const defaultLevelState: ThreadLevelState = {
  sortMode: 'newest',
  pagination: { page: 0, pageSize: 20 },
};
