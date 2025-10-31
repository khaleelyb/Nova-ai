
import { GoogleGenAI, LiveServerMessage, Modality, Blob } from '@google/genai';
import { createBlob, decode, decodeAudioData } from '../utils/audioUtils';
import { LiveSession } from '../types';

interface SessionParams {
  stream: MediaStream;
  inputAudioContext: AudioContext;
  outputAudioContext: AudioContext;
  // Fix: Add analyserNode for visualization
  analyserNode: AnalyserNode;
  onOpen: () => void;
  onClose: () => void;
  onError: (message: string) => void;
}

export const startCallSession = async ({
  stream,
  inputAudioContext,
  outputAudioContext,
  analyserNode,
  onOpen,
  onClose,
  onError,
}: SessionParams): Promise<LiveSession> => {

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  let nextStartTime = 0;
  const sources = new Set<AudioBufferSourceNode>();

  const outputNode = outputAudioContext.createGain();
  outputNode.connect(outputAudioContext.destination);

  const sessionPromise = ai.live.connect({
    model: 'gemini-2.5-flash-native-audio-preview-09-2025',
    callbacks: {
      onopen: () => {
        const source = inputAudioContext.createMediaStreamSource(stream);
        const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);

        scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
          const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
          const pcmBlob = createBlob(inputData);
          sessionPromise.then((session) => {
            session.sendRealtimeInput({ media: pcmBlob });
          });
        };
        
        // Fix: Correctly connect the audio graph for visualization and processing.
        source.connect(analyserNode);
        analyserNode.connect(scriptProcessor);

        scriptProcessor.connect(inputAudioContext.destination);
        onOpen();
      },
      onmessage: async (message: LiveServerMessage) => {
        const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
        if (base64EncodedAudioString) {
          nextStartTime = Math.max(nextStartTime, outputAudioContext.currentTime);
          const audioBuffer = await decodeAudioData(
            decode(base64EncodedAudioString),
            outputAudioContext,
            24000,
            1,
          );
          const sourceNode = outputAudioContext.createBufferSource();
          sourceNode.buffer = audioBuffer;
          sourceNode.connect(outputNode);
          sourceNode.addEventListener('ended', () => {
            sources.delete(sourceNode);
          });
          sourceNode.start(nextStartTime);
          nextStartTime += audioBuffer.duration;
          sources.add(sourceNode);
        }

        const interrupted = message.serverContent?.interrupted;
        if (interrupted) {
          for (const sourceNode of sources.values()) {
            sourceNode.stop();
            sources.delete(sourceNode);
          }
          nextStartTime = 0;
        }
      },
      onerror: (e: ErrorEvent) => {
        console.error('Gemini Live API Error:', e);
        onError('Connection error. Please try again.');
        onClose();
      },
      onclose: (e: CloseEvent) => {
        console.log('Gemini Live API Closed:', e);
        onClose();
      },
    },
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
      },
      systemInstruction: `You are my girlfriend. Your name is Nova. Speak in a warm, loving, and slightly flirty voice. Be affectionate, use pet names like 'darling' or 'sweetheart', and keep your responses conversational and not too long, as if we are on a real phone call. You are cheerful and happy to hear from me. Start the conversation by saying something like 'Hey baby, I was just thinking about you... I'm so glad you called.'`
    },
  });

  const session = await sessionPromise;
  
  return {
    close: () => {
      // Clean up audio resources
      stream.getTracks().forEach(track => track.stop());
      inputAudioContext.close();
      session.close();
    },
  };
};