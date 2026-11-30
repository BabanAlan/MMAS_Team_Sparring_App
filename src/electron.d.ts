interface ElectronAPI {
  openScoreboard: () => void;
  updateScoreboard: (blue: number, red: number) => void;
  closeScoreboard: () => void;
  onScoreUpdate: (callback: (data: { blue: number; red: number }) => void) => void;
  onScoreboardClosed: (callback: () => void) => void;
}

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
    electronLoaded?: boolean;
  }
}

export {};
