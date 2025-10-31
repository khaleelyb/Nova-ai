
import React from 'react';
import { CallState } from '../types';
import { Icon } from './Icon';
import { useTimer } from '../hooks/useTimer';
import { AudioVisualizer } from './AudioVisualizer';

interface CallScreenProps {
  callState: CallState;
  onAnswer: () => void;
  onHangUp: () => void;
  errorMessage: string | null;
  analyserNode: AnalyserNode | null;
}

const UserProfile: React.FC = () => (
    <div className="flex flex-col items-center">
        <div className="w-32 h-32 rounded-full overflow-hidden bg-gray-700 mb-4 ring-4 ring-gray-600/50">
            <img src="https://picsum.photos/seed/girlfriend/200" alt="Nova" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-4xl font-light">Nova</h1>
        <p className="text-gray-400 text-lg mt-1">Mobile</p>
    </div>
);

const IncomingCallScreen: React.FC<{ onAnswer: () => void; onHangUp: () => void }> = ({ onAnswer, onHangUp }) => (
    <div className="bg-gray-900 flex flex-col justify-between items-center h-full p-8 pt-24 pb-16">
        <UserProfile />
        <div className="w-full flex justify-around items-center">
            <button onClick={onHangUp} className="bg-red-500 hover:bg-red-600 rounded-full w-20 h-20 flex items-center justify-center transition-transform transform hover:scale-110">
                <Icon name="hangup" className="w-10 h-10 text-white" />
            </button>
            <button onClick={onAnswer} className="bg-green-500 hover:bg-green-600 rounded-full w-20 h-20 flex items-center justify-center transition-transform transform hover:scale-110 animate-pulse">
                <Icon name="phone" className="w-10 h-10 text-white" />
            </button>
        </div>
    </div>
);

const ConnectingScreen: React.FC = () => (
    <div className="bg-gray-800 flex flex-col justify-center items-center h-full p-8 text-center">
        <UserProfile />
        <div className="mt-8 flex items-center space-x-3">
            <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse delay-0"></div>
            <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse delay-200"></div>
            <div className="w-3 h-3 bg-blue-400 rounded-full animate-pulse delay-400"></div>
            <p className="text-lg text-gray-300">Connecting...</p>
        </div>
    </div>
);

const InCallScreen: React.FC<{ onHangUp: () => void; analyserNode: AnalyserNode | null }> = ({ onHangUp, analyserNode }) => {
    const { time } = useTimer();
    return (
        <div className="bg-gray-800 flex flex-col justify-between items-center h-full p-8 pt-24 pb-16">
            <div className="text-center">
                <UserProfile />
                <p className="text-lg text-gray-400 mt-4">{time}</p>
            </div>
            <div className="w-full h-24 flex items-center justify-center">
                {analyserNode && <AudioVisualizer analyserNode={analyserNode} />}
            </div>
            <button onClick={onHangUp} className="bg-red-500 hover:bg-red-600 rounded-full w-20 h-20 flex items-center justify-center transition-transform transform hover:scale-110">
                <Icon name="hangup" className="w-10 h-10 text-white" />
            </button>
        </div>
    );
};

const ErrorScreen: React.FC<{ onHangUp: () => void; message: string }> = ({ onHangUp, message }) => (
    <div className="bg-gray-900 flex flex-col justify-center items-center h-full p-8 text-center">
        <Icon name="error" className="w-16 h-16 text-red-400 mb-4" />
        <h2 className="text-2xl font-semibold text-white">Call Failed</h2>
        <p className="text-gray-400 mt-2 max-w-xs">{message}</p>
        <button onClick={onHangUp} className="mt-8 bg-blue-500 hover:bg-blue-600 text-white font-bold py-3 px-6 rounded-full transition-colors">
            Try Again
        </button>
    </div>
);

export const CallScreen: React.FC<CallScreenProps> = ({ callState, onAnswer, onHangUp, errorMessage, analyserNode }) => {
  switch (callState) {
    case CallState.INCOMING:
      return <IncomingCallScreen onAnswer={onAnswer} onHangUp={onHangUp} />;
    case CallState.CONNECTING:
      return <ConnectingScreen />;
    case CallState.CONNECTED:
      return <InCallScreen onHangUp={onHangUp} analyserNode={analyserNode} />;
    case CallState.ERROR:
      return <ErrorScreen onHangUp={onHangUp} message={errorMessage || "An unknown error occurred."} />;
    default:
      return null;
  }
};
