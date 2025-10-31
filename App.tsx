
import React, { useState, useRef, useCallback } from 'react';
import { CallState, LiveSession } from './types';
import { startCallSession } from './services/geminiService';
import { CallScreen } from './components/CallScreen';

const App: React.FC = () => {
  const [callState, setCallState] = useState<CallState>(CallState.INCOMING);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const sessionRef = useRef<LiveSession | null>(null);
  const outputAudioContextRef = useRef<AudioContext | null>(null);

  const handleAnswerCall = useCallback(async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Media Devices API not supported.');
      }
      setCallState(CallState.CONNECTING);
      
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      // Fix: Cast window to any to access webkitAudioContext for cross-browser compatibility.
      const inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      
      const analyser = inputAudioContext.createAnalyser();
      analyser.fftSize = 256;
      setAnalyserNode(analyser);
      
      // Fix: Cast window to any to access webkitAudioContext for cross-browser compatibility.
      outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      const session = await startCallSession({
        stream,
        inputAudioContext,
        outputAudioContext: outputAudioContextRef.current,
        analyserNode: analyser,
        onOpen: () => setCallState(CallState.CONNECTED),
        onClose: () => handleHangUp(),
        onError: (message) => {
          setErrorMessage(message);
          setCallState(CallState.ERROR);
        },
      });

      sessionRef.current = session;
    } catch (error) {
      console.error('Failed to start call:', error);
      setErrorMessage(error instanceof Error ? error.message : 'An unknown error occurred.');
      setCallState(CallState.ERROR);
    }
  }, []);

  const handleHangUp = useCallback(() => {
    sessionRef.current?.close();
    sessionRef.current = null;
    
    outputAudioContextRef.current?.close();
    outputAudioContextRef.current = null;

    setAnalyserNode(null);

    setCallState(CallState.INCOMING);
    setErrorMessage(null);
  }, []);
  
  return (
    <div className="w-screen h-screen bg-gray-900 text-white flex items-center justify-center">
      <div className="w-full max-w-sm h-full md:h-[800px] md:max-h-[90vh] bg-black rounded-lg shadow-2xl overflow-hidden relative flex flex-col">
        <CallScreen 
          callState={callState}
          onAnswer={handleAnswerCall}
          onHangUp={handleHangUp}
          errorMessage={errorMessage}
          analyserNode={analyserNode}
        />
      </div>
    </div>
  );
};

export default App;