import { useState, useEffect } from 'react';

interface ScoreboardProps {
  blueScore: number;
  redScore: number;
}

function Scoreboard({ blueScore: initialBlue, redScore: initialRed }: ScoreboardProps) {
  const [blueScore, setBlueScore] = useState(initialBlue);
  const [redScore, setRedScore] = useState(initialRed);

  useEffect(() => {
    if (window.electronAPI?.onScoreUpdate) {
      window.electronAPI.onScoreUpdate(({ blue, red }) => {
        setBlueScore(blue);
        setRedScore(red);
      });
    }
  }, []);

  return (
    <div className="h-screen w-screen flex bg-black">
      <div className="flex-1 bg-[#0D92FF] flex items-center justify-center">
        <span className="text-[45vh] font-bold text-white select-none">
          {blueScore}
        </span>
      </div>
      <div className="flex-1 bg-[#FF390D] flex items-center justify-center">
        <span className="text-[45vh] font-bold text-white select-none">
          {redScore}
        </span>
      </div>
    </div>
  );
}

export default Scoreboard;
