import { useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { InterviewPage } from './pages/InterviewPage';
import { HistoryPage } from './pages/HistoryPage';
import { ArchitecturePage } from './pages/ArchitecturePage';
import { checkHealth, deleteAnalysis, listAnalyses, listInterviews } from './lib/api';

export default function App() {
  const [activePage, setActivePage] = useState('dashboard');
  const [health, setHealth] = useState(null);
  const [analyses, setAnalyses] = useState([]);
  const [interviews, setInterviews] = useState([]);
  const [selectedAnalysis, setSelectedAnalysis] = useState(null);
  const [activeResumeText, setActiveResumeText] = useState('');

  useEffect(() => {
    async function boot() {
      const [h, a, iv] = await Promise.all([
        checkHealth(),
        listAnalyses().catch(() => []),
        listInterviews().catch(() => []),
      ]);
      setHealth(h);
      setAnalyses(a);
      setInterviews(iv);
    }
    boot();
  }, []);

  function handleAnalyzed(record, rawText) {
    setSelectedAnalysis(record);
    setActiveResumeText(rawText || '');
    setAnalyses((prev) => [record, ...prev.filter((item) => item.id !== record.id)]);
  }

  function handleInterviewScored(record) {
    setInterviews((prev) => [record, ...prev]);
  }

  function handleSelectAnalysis(item) {
    setSelectedAnalysis(item);
    setActivePage('analyzer');
  }

  async function handleDeleteAnalysis(id) {
    try {
      await deleteAnalysis(id);
      setAnalyses((prev) => prev.filter((item) => item.id !== id));
      if (selectedAnalysis?.id === id) setSelectedAnalysis(null);
    } catch {
      // Keep UI state intact if delete fails
    }
  }

  function handlePracticeInterview(result, rawText) {
    setSelectedAnalysis(result);
    if (rawText) setActiveResumeText(rawText);
    setActivePage('interview');
  }

  return (
    <Layout activePage={activePage} onNavigate={setActivePage} health={health}>
      {activePage === 'dashboard' && (
        <DashboardPage
          analyses={analyses}
          interviews={interviews}
          health={health}
          onNavigate={setActivePage}
          onSelectAnalysis={handleSelectAnalysis}
        />
      )}
      {activePage === 'analyzer' && (
        <AnalyzerPage
          initialResult={selectedAnalysis}
          onAnalyzed={handleAnalyzed}
          onPracticeInterview={handlePracticeInterview}
        />
      )}
      {activePage === 'interview' && (
        <InterviewPage
          activeRole={selectedAnalysis?.targetRole || 'Cloud / AWS Engineer'}
          activeResumeText={activeResumeText}
          activeMissingSkills={selectedAnalysis?.missingSkills || []}
          onInterviewScored={handleInterviewScored}
        />
      )}
      {activePage === 'history' && (
        <HistoryPage
          analyses={analyses}
          interviews={interviews}
          health={health}
          onSelectAnalysis={handleSelectAnalysis}
          onDeleteAnalysis={handleDeleteAnalysis}
        />
      )}
      {activePage === 'architecture' && <ArchitecturePage health={health} />}
    </Layout>
  );
}
