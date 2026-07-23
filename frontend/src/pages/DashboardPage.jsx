import Navbar from '../components/layout/Navbar';
import TaskBoard from '../components/tasks/TaskBoard';

const DashboardPage = () => (
  <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
    <Navbar />
    <main style={{ padding: '24px', maxWidth: '1200px', margin: '0 auto' }}>
      <TaskBoard />
    </main>
  </div>
);
export default DashboardPage;
