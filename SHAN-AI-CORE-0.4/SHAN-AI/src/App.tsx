import React from 'react';
import { ShanProvider, useShan } from './context/ShanContext';
import { CommandShell } from './components/CommandShell';
import { OverviewPage } from './pages/OverviewPage';
import { AiChatPage } from './pages/AiChatPage';
import { VoiceAssistantPage } from './pages/VoiceAssistantPage';
import { AiBrainPage } from './pages/AiBrainPage';
import { ComputerControlPage } from './pages/ComputerControlPage';
import { WebIntelligencePage } from './pages/WebIntelligencePage';
import { TaskManagerPage } from './pages/TaskManagerPage';
import { MemoryPage } from './pages/MemoryPage';
import { ConnectedDevicesPage } from './pages/ConnectedDevicesPage';
import { ActivityCentrePage } from './pages/ActivityCentrePage';
import { SettingsPage } from './pages/SettingsPage';

const ActiveViewport: React.FC = () => {
  const { activePage } = useShan();

  switch (activePage) {
    case 'overview':
      return <OverviewPage />;
    case 'chat':
      return <AiChatPage />;
    case 'voice':
      return <VoiceAssistantPage />;
    case 'brain':
      return <AiBrainPage />;
    case 'control':
      return <ComputerControlPage />;
    case 'web':
      return <WebIntelligencePage />;
    case 'tasks':
      return <TaskManagerPage />;
    case 'memory':
      return <MemoryPage />;
    case 'devices':
      return <ConnectedDevicesPage />;
    case 'activity':
      return <ActivityCentrePage />;
    case 'settings':
      return <SettingsPage />;
    default:
      return <OverviewPage />;
  }
};

export default function App() {
  return (
    <ShanProvider>
      <CommandShell>
        <ActiveViewport />
      </CommandShell>
    </ShanProvider>
  );
}
