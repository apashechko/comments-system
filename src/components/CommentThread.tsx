import { useMemo, useState } from 'react';
import type { Comment, ThreadState } from '../core/types';
import { defaultLevelState, ROOT_KEY } from '../core/types';
import { buildCommentIndex, getVisibleLevel, levelKey, type CommentIndex } from '../core/commentTree';
import { useVirtualList } from '../hooks/useVirtualList';

const ESTIMATED_ROW_HEIGHT = 88;
const CONTAINER_HEIGHT = 480;

interface CommentThreadProps {
  comments: Comment[];
}

export function CommentThread({ comments }: CommentThreadProps) {
  const index = useMemo(() => buildCommentIndex(comments), [comments]);

  const [threadState, setThreadState] = useState<ThreadState>({
    [ROOT_KEY]: defaultLevelState,
  });

  const getLevelState = (parentId: string | null) =>
    threadState[levelKey(parentId)] ?? defaultLevelState;

  const setLevelState = (parentId: string | null, updates: Partial<typeof defaultLevelState>) => {
    const key = levelKey(parentId);
    setThreadState((prev) => ({
      ...prev,
      [key]: { ...(prev[key] ?? defaultLevelState), ...updates },
    }));
  };

  const rootLevel = getVisibleLevel(index, null, getLevelState(null));
  const itemIds = rootLevel.visible.map((c) => c.id);

  const { containerRef, onScroll, virtualItems, totalHeight, measureRef } = useVirtualList({
    itemIds,
    estimatedItemHeight: ESTIMATED_ROW_HEIGHT,
    containerHeight: CONTAINER_HEIGHT,
  });

  return (
    <div>
      <div className="thread-controls">
        <label>
          Sort:{' '}
          <select
            value={getLevelState(null).sortMode}
            onChange={(e) =>
              setLevelState(null, {
                sortMode: e.target.value as 'newest' | 'popular',
                pagination: { page: 0, pageSize: defaultLevelState.pagination.pageSize },
              })
            }
          >
            <option value="newest">Newest</option>
            <option value="popular">Popular</option>
          </select>
        </label>
        <span className="thread-count">{rootLevel.totalCount} comments</span>
      </div>

      <div
        ref={containerRef}
        onScroll={onScroll}
        style={{ height: CONTAINER_HEIGHT, overflowY: 'auto', position: 'relative' }}
      >
        <div style={{ height: totalHeight, position: 'relative' }}>
          {virtualItems.map(({ id, index: itemIndex, offsetTop }) => {
            const comment = rootLevel.visible[itemIndex];
            if (!comment) return null;
            return (
              <div
                key={comment.id}
                ref={measureRef(id)}
                style={{
                  position: 'absolute',
                  top: offsetTop,
                  left: 0,
                  right: 0,
                }}
              >
                <CommentRow comment={comment} index={index} />
              </div>
            );
          })}
        </div>
      </div>

      {rootLevel.hasMore && (
        <button
          onClick={() =>
            setLevelState(null, {
              pagination: {
                page: getLevelState(null).pagination.page + 1,
                pageSize: getLevelState(null).pagination.pageSize,
              },
            })
          }
        >
          Load more
        </button>
      )}
    </div>
  );
}

function CommentRow({ comment, index }: { comment: Comment; index: CommentIndex }) {
  const [expanded, setExpanded] = useState(false);
  const [replyState, setReplyState] = useState(defaultLevelState);
  const replyLevel = getVisibleLevel(index, comment.id, replyState);

  return (
    <div className="comment-row">
      <div className="comment-header">
        <strong>{comment.author}</strong>
        <span className="comment-likes">▲ {comment.likes}</span>
      </div>
      <p className="comment-text">{comment.text}</p>
      {comment.replyCount > 0 && (
        <button onClick={() => setExpanded((v) => !v)}>
          {expanded ? 'Hide replies' : `Show ${comment.replyCount} replies`}
        </button>
      )}
      {expanded && (
        <div className="replies">
          {replyLevel.visible.map((reply) => (
            <div key={reply.id} className="reply-row">
              <strong>{reply.author}</strong>: {reply.text}
            </div>
          ))}
          {replyLevel.hasMore && (
            <button
              onClick={() =>
                setReplyState((s) => ({
                  ...s,
                  pagination: { ...s.pagination, page: s.pagination.page + 1 },
                }))
              }
            >
              More replies
            </button>
          )}
        </div>
      )}
    </div>
  );
}
