import { useMemo } from 'react';
import { CommentThread } from './components/CommentThread';
import { generateMockComments } from './core/mockData';
import './App.css';

function App() {
  const comments = useMemo(() => generateMockComments(500), []);

  return (
    <div className="app">
      <h1>Comment System</h1>
      <p className="subtitle">
        {comments.length} comments total · only visible rows are mounted in the DOM
      </p>
      <CommentThread comments={comments} />
    </div>
  );
}

export default App;
