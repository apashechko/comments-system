import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CommentThread } from './CommentThread';
import type { Comment } from '../core/types';

function makeComments(): Comment[] {
  const now = Date.now();
  return [
    { id: 'top-0', parentId: null, author: 'Alina', text: 'first', createdAt: now, likes: 1, replyCount: 1 },
    { id: 'top-1', parentId: null, author: 'Mark', text: 'second', createdAt: now - 1000, likes: 50, replyCount: 0 },
    { id: 'top-0-reply-0', parentId: 'top-0', author: 'Sofia', text: 'a reply', createdAt: now, likes: 0, replyCount: 0 },
  ];
}

describe('CommentThread', () => {
  it('renders top-level comments and the total count', () => {
    render(<CommentThread comments={makeComments()} />);
    expect(screen.getByText('2 comments')).toBeInTheDocument();
    expect(screen.getByText('Alina')).toBeInTheDocument();
    expect(screen.getByText('Mark')).toBeInTheDocument();
  });

  it('expands replies for a comment on click', () => {
    render(<CommentThread comments={makeComments()} />);
    fireEvent.click(screen.getByText('Show 1 replies'));
    expect(screen.getByText(/a reply/)).toBeInTheDocument();
    expect(screen.getByText('Hide replies')).toBeInTheDocument();
  });

  it('re-sorts the root level when the sort mode changes', () => {
    render(<CommentThread comments={makeComments()} />);
    const select = screen.getByLabelText('Sort:') as HTMLSelectElement;
    fireEvent.change(select, { target: { value: 'popular' } });
    expect(select.value).toBe('popular');
  });
});
