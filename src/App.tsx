import React, { useState, useEffect } from 'react';
import { Plus, Minus, Timer, RotateCcw, Save, Play } from 'lucide-react';
import * as XLSX from 'xlsx';

interface Player {
  name: string;
  score: number;
  missed: number;
  team: 'blue' | 'red';
}

interface TeamData {
  name: string;
  players: string[];
}

function App() {
  const [teams, setTeams] = useState<TeamData[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<{ blue?: TeamData; red?: TeamData }>({});
  const [blueTeam, setBlueTeam] = useState<Player[]>([]);
  const [redTeam, setRedTeam] = useState<Player[]>([]);
  const [activeBluePlayer, setActiveBluePlayer] = useState<Player | null>(null);
  const [activeRedPlayer, setActiveRedPlayer] = useState<Player | null>(null);
  const [division, setDivision] = useState('');
  const [scoreboardOpen, setScoreboardOpen] = useState(false);
  const [time, setTime] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [showTimeAlert, setShowTimeAlert] = useState(false);
  const [showPauseAlert, setShowPauseAlert] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    let intervalId: number;
    if (isRunning) {
      intervalId = window.setInterval(() => {
        setTime(prevTime => {
          const newTime = prevTime + 1;
          if (newTime === 300) {
            setShowTimeAlert(true);
          }
          return newTime;
        });
      }, 1000);
    }
    return () => clearInterval(intervalId);
  }, [isRunning]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const resetGame = () => {
    setTeams([]);
    setSelectedTeams({});
    setBlueTeam([]);
    setRedTeam([]);
    setActiveBluePlayer(null);
    setActiveRedPlayer(null);
    setDivision('');
    setTime(0);
    setIsRunning(false);
    setShowTimeAlert(false);
    setShowPauseAlert(false);
    setGameStarted(false);
    if (scoreboardOpen && window.electronAPI) {
      window.electronAPI.closeScoreboard();
    }
    setScoreboardOpen(false);
    setShowConfirmation(false);
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    setDivision(file.name.replace('.txt', ''));

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const lines = text.split('\n').map(line => line.trim());
      
      const parsedTeams: TeamData[] = [];
      let currentTeam: TeamData | null = null;

      for (const line of lines) {
        if (line === '') {
          currentTeam = null;
          continue;
        }

        if (!currentTeam) {
          currentTeam = { name: line, players: [] };
          parsedTeams.push(currentTeam);
        } else {
          currentTeam.players.push(line);
        }
      }

      setTeams(parsedTeams);
    };
    reader.readAsText(file);
  };

  const handleTeamSelect = (team: TeamData, side: 'blue' | 'red') => {
    if (selectedTeams.blue?.name === team.name || selectedTeams.red?.name === team.name) {
      return;
    }
    
    setSelectedTeams(prev => ({ ...prev, [side]: team }));
  };

  const startGame = () => {
    if (!selectedTeams.blue || !selectedTeams.red) return;

    const bluePlayers = selectedTeams.blue.players.map(name => ({
      name,
      score: 0,
      missed: 0,
      team: 'blue' as const
    }));

    const redPlayers = selectedTeams.red.players.map(name => ({
      name,
      score: 0,
      missed: 0,
      team: 'red' as const
    }));

    setBlueTeam(bluePlayers);
    setRedTeam(redPlayers);
    setGameStarted(true);
  };

  const handleTimerStop = () => {
    setIsRunning(false);
    setShowPauseAlert(true);
  };

  const handleTimerResume = () => {
    setIsRunning(true);
    setShowPauseAlert(false);
  };

  const openScoreboard = () => {
    if (window.electronAPI) {
      window.electronAPI.openScoreboard();
      setScoreboardOpen(true);
    }
  };

  const getTotalScore = (team: Player[]) =>
    team.reduce((sum, player) => sum + player.score, 0);

  const blueScore = getTotalScore(blueTeam);
  const redScore = getTotalScore(redTeam);

  useEffect(() => {
    if (scoreboardOpen && window.electronAPI) {
      window.electronAPI.updateScoreboard(blueScore, redScore);
    }
  }, [blueTeam, redTeam, scoreboardOpen, blueScore, redScore]);

  useEffect(() => {
    if (!window.electronAPI?.onScoreboardClosed) return;
    window.electronAPI.onScoreboardClosed(() => setScoreboardOpen(false));
  }, []);

  const exportToExcel = () => {
    const blueScore = getTotalScore(blueTeam);
    const redScore = getTotalScore(redTeam);
    
    const data = [
      ['Результаты ' + division],
      [],
      [`${blueScore > redScore ? 'Победила команда Синих!' : redScore > blueScore ? 'Победила команда Красных!' : 'Ничья!'}`],
      [`Общий счет: ${blueScore} : ${redScore}`],
      [],
      ['Игрок', 'Очки', 'Пропустил', 'Разница', 'КПД', 'Команда'],
      ...[...blueTeam, ...redTeam]
        .sort((a, b) => (b.score / Math.max(b.missed, 1)) - (a.score / Math.max(a.missed, 1)))
        .map(player => [
          player.name,
          player.score,
          player.missed,
          player.score - player.missed,
          (player.score / Math.max(player.missed, 1)).toFixed(2),
          player.team === 'blue' ? 'Синие' : 'Красные'
        ])
    ];

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet(data);
    XLSX.utils.book_append_sheet(wb, ws, 'Результаты');

    const now = new Date();
    const fileName = `${division}_${now.toISOString().split('T')[0]}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  const updateScore = (team: 'blue' | 'red', delta: number) => {
    if (team === 'blue' && activeBluePlayer && activeRedPlayer) {
      setBlueTeam(prev => prev.map(player => 
        player.name === activeBluePlayer.name 
          ? { ...player, score: player.score + delta }
          : player
      ));
      setRedTeam(prev => prev.map(player =>
        player.name === activeRedPlayer.name
          ? { ...player, missed: player.missed + Math.abs(delta) }
          : player
      ));
    } else if (team === 'red' && activeRedPlayer && activeBluePlayer) {
      setRedTeam(prev => prev.map(player =>
        player.name === activeRedPlayer.name
          ? { ...player, score: player.score + delta }
          : player
      ));
      setBlueTeam(prev => prev.map(player =>
        player.name === activeBluePlayer.name
          ? { ...player, missed: player.missed + Math.abs(delta) }
          : player
      ));
    }
  };

  if (teams.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen">
        <h1 className="text-3xl font-bold mb-8">Выберите файл с участниками</h1>
        <label className="bg-blue-500 text-white px-6 py-3 rounded-lg cursor-pointer hover:bg-blue-600 transition-colors">
          <input
            type="file"
            accept=".txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          Выбрать файл
        </label>
      </div>
    );
  }

  if (!gameStarted) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <h1 className="text-3xl font-bold mb-8">Выберите команды</h1>
        <div className="grid grid-cols-2 gap-8">
          <div className="bg-red-100 p-6 rounded-lg">
            <h2 className="text-2xl font-bold text-red-800 mb-4">Красная команда</h2>
            <div className="space-y-2">
              {teams.map(team => (
                <div
                  key={team.name}
                  className={`p-4 rounded-lg cursor-pointer transition-colors ${
                    selectedTeams.red?.name === team.name
                      ? 'bg-red-500 text-white'
                      : selectedTeams.blue?.name === team.name
                      ? 'bg-gray-200 cursor-not-allowed'
                      : 'bg-white hover:bg-red-200'
                  }`}
                  onClick={() => handleTeamSelect(team, 'red')}
                >
                  <div className="font-medium">{team.name}</div>
                  <div className="text-sm mt-1">
                    {team.players.length} игроков
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-blue-100 p-6 rounded-lg">
            <h2 className="text-2xl font-bold text-blue-800 mb-4">Синяя команда</h2>
            <div className="space-y-2">
              {teams.map(team => (
                <div
                  key={team.name}
                  className={`p-4 rounded-lg cursor-pointer transition-colors ${
                    selectedTeams.blue?.name === team.name
                      ? 'bg-blue-500 text-white'
                      : selectedTeams.red?.name === team.name
                      ? 'bg-gray-200 cursor-not-allowed'
                      : 'bg-white hover:bg-blue-200'
                  }`}
                  onClick={() => handleTeamSelect(team, 'blue')}
                >
                  <div className="font-medium">{team.name}</div>
                  <div className="text-sm mt-1">
                    {team.players.length} игроков
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
        {selectedTeams.blue && selectedTeams.red && (
          <div className="mt-8 flex justify-center">
            <button
              onClick={startGame}
              className="bg-green-500 text-white px-8 py-3 rounded-lg text-lg font-semibold hover:bg-green-600 transition-colors"
            >
              Начать игру
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-between mb-8">
          <div className="flex items-center gap-4">
            <h1 className="text-3xl font-bold">{division}</h1>
            <button
              onClick={() => setShowConfirmation(true)}
              className="bg-gray-500 text-white px-4 py-2 rounded-lg hover:bg-gray-600 transition-colors flex items-center gap-2"
            >
              <RotateCcw size={20} />
              Новый дивизион
            </button>
          </div>
          <div className="flex gap-4 items-center">
            <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-lg">
              <Timer size={20} className={isRunning ? 'text-green-500' : 'text-gray-500'} />
              <span className="text-xl font-mono">{formatTime(time)}</span>
              <button
                onClick={isRunning ? handleTimerStop : handleTimerResume}
                className={`px-3 py-1 rounded ${
                  isRunning 
                    ? 'bg-red-500 hover:bg-red-600' 
                    : 'bg-green-500 hover:bg-green-600'
                } text-white text-sm`}
              >
                {isRunning ? 'Стоп' : 'Старт'}
              </button>
            </div>
            <button
              onClick={openScoreboard}
              className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
            >
              Открыть табло
            </button>
            <button
              onClick={exportToExcel}
              className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-2"
            >
              <Save size={20} />
              Сохранить результат
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8">
          {/* Red Team */}
          <div className="bg-red-100 p-6 rounded-lg">
            <h2 className="text-2xl font-bold text-red-800 mb-4">
              {selectedTeams.red?.name} - Счёт: {redScore}
            </h2>
            <div className="space-y-2">
              {redTeam.map(player => (
                <div
                  key={player.name}
                  className={`p-4 rounded-lg cursor-pointer transition-colors ${
                    activeRedPlayer?.name === player.name
                      ? 'bg-red-500 text-white'
                      : 'bg-white hover:bg-red-200'
                  }`}
                  onClick={() => setActiveRedPlayer(player)}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{player.name}</span>
                    <span>{player.score}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-4">
              <button
                onClick={() => updateScore('red', -1)}
                className="flex-1 bg-red-500 text-white p-3 rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center"
                disabled={!activeBluePlayer || !activeRedPlayer}
              >
                <Minus size={24} />
              </button>
              <button
                onClick={() => updateScore('red', 1)}
                className="flex-1 bg-red-500 text-white p-3 rounded-lg hover:bg-red-600 transition-colors flex items-center justify-center"
                disabled={!activeBluePlayer || !activeRedPlayer}
              >
                <Plus size={24} />
              </button>
            </div>
          </div>

          {/* Blue Team */}
          <div className="bg-blue-100 p-6 rounded-lg">
            <h2 className="text-2xl font-bold text-blue-800 mb-4">
              {selectedTeams.blue?.name} - Счёт: {blueScore}
            </h2>
            <div className="space-y-2">
              {blueTeam.map(player => (
                <div
                  key={player.name}
                  className={`p-4 rounded-lg cursor-pointer transition-colors ${
                    activeBluePlayer?.name === player.name
                      ? 'bg-blue-500 text-white'
                      : 'bg-white hover:bg-blue-200'
                  }`}
                  onClick={() => setActiveBluePlayer(player)}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{player.name}</span>
                    <span>{player.score}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-4 mt-4">
              <button
                onClick={() => updateScore('blue', -1)}
                className="flex-1 bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center"
                disabled={!activeBluePlayer || !activeRedPlayer}
              >
                <Minus size={24} />
              </button>
              <button
                onClick={() => updateScore('blue', 1)}
                className="flex-1 bg-blue-500 text-white p-3 rounded-lg hover:bg-blue-600 transition-colors flex items-center justify-center"
                disabled={!activeBluePlayer || !activeRedPlayer}
              >
                <Plus size={24} />
              </button>
            </div>
          </div>
        </div>

        {/* Time Alert Modal */}
        {showTimeAlert && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-8">
              <h2 className="text-2xl font-bold mb-4">Уведомление</h2>
              <p className="text-lg mb-6">Прошло 5 минут!</p>
              <button
                onClick={() => setShowTimeAlert(false)}
                className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
              >
                Закрыть
              </button>
            </div>
          </div>
        )}

        {/* Pause Alert Modal */}
        {showPauseAlert && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-8 text-center">
              <h2 className="text-2xl font-bold mb-4">Спарринг приостановлен</h2>
              <button
                onClick={handleTimerResume}
                className="bg-green-500 text-white px-6 py-2 rounded-lg hover:bg-green-600 transition-colors flex items-center gap-2 mx-auto"
              >
                <Play size={20} />
                Продолжить
              </button>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        {showConfirmation && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <div className="bg-white rounded-lg p-8">
              <h2 className="text-2xl font-bold mb-4">Подтверждение</h2>
              <p className="text-lg mb-6">Выбрать новый дивизион?</p>
              <div className="flex gap-4 justify-end">
                <button
                  onClick={() => setShowConfirmation(false)}
                  className="bg-gray-500 text-white px-6 py-2 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Отмена
                </button>
                <button
                  onClick={exportToExcel}
                  className="bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 transition-colors"
                >
                  Сохранить результаты
                </button>
                <button
                  onClick={resetGame}
                  className="bg-blue-500 text-white px-6 py-2 rounded-lg hover:bg-blue-600 transition-colors"
                >
                  Подтвердить
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;