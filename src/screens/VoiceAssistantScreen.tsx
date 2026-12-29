import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2, VolumeX } from 'lucide-react';
import { ChatMessage, LanguageCode, Task } from '../types';
import { ActionConfirmCard } from '../components/ActionConfirmCard';
import {
  getSpeechRecognition,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakText,
  SpeechRecognitionLike,
  stopSpeaking,
} from '../services/voice/voiceService';

interface VoiceAssistantScreenProps {
  language: LanguageCode;
  voiceReplyEnabled: boolean;
  onToggleVoiceReply: () => void;
  tasks: Task[];
  sending: boolean;
  error: string | null;
  onSendMessage: (text: string, overrideLang?: LanguageCode) => Promise<ChatMessage | null>;
  onApproveAction: (messageId: string) => void;
  onCancelAction: (messageId: string) => void;
  messages: ChatMessage[];
}

export function VoiceAssistantScreen({
  language,
  voiceReplyEnabled,
  onToggleVoiceReply,
  tasks,
  sending,
  error,
  onSendMessage,
  onApproveAction,
  onCancelAction,
  messages,
}: VoiceAssistantScreenProps) {
  const [voiceLang, setVoiceLang] = useState<LanguageCode>(language);
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [lastMsgId, setLastMsgId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const supported = isSpeechRecognitionSupported();
  const lastAssistantMsg = lastMsgId
    ? messages.find((m) => m.id === lastMsgId) ?? null
    : [...messages].reverse().find((m) => m.role === 'assistant') ?? null;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeaking();
    };
  }, []);

  const startRecording = () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setMicError('Speech recognition is not supported in this browser. You can still type your transcript below.');
      return;
    }

    setMicError(null);
    const recognition = new Recognition();
    recognition.lang = voiceLang === 'ur' ? 'ur-PK' : voiceLang === 'ur-rom' ? 'en-PK' : 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;

    let finalBuffer = transcript ? `${transcript.trim()} ` : '';

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const chunk = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalBuffer += `${chunk} `;
        } else {
          interim += chunk;
        }
      }
      setTranscript(`${finalBuffer}${interim}`.trim());
    };

    recognition.onerror = (event) => {
      setRecording(false);
      if (event.error === 'not-allowed') {
        setMicError('Microphone permission denied. Allow microphone access in your browser settings.');
      } else {
        setMicError(`Microphone stopped (${event.error}). Try again or edit the text manually.`);
      }
    };

    recognition.onend = () => setRecording(false);

    recognitionRef.current = recognition;
    setRecording(true);
    recognition.start();
  };

  const stopRecording = () => {
    recognitionRef.current?.stop();
    setRecording(false);
  };

  const handleAnalyze = async () => {
    if (!transcript.trim() || sending) return;
    stopRecording();
    const reply = await onSendMessage(transcript, voiceLang);
    if (reply) {
      setLastMsgId(reply.id);
    }
  };

  return (
    <div className="animate-janan-in max-w-3xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Voice Assistant
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Record one or multiple tasks in English, Roman Urdu, or Urdu. Review and edit the transcript before scheduling.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <select
            aria-label="Voice recognition language"
            value={voiceLang}
            onChange={(e) => setVoiceLang(e.target.value as LanguageCode)}
            className="h-9 px-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] text-xs font-medium text-slate-700 dark:text-slate-200"
          >
            <option value="en">English (US)</option>
            <option value="ur-rom">Roman Urdu / PK</option>
            <option value="ur">Urdu (Pakistan)</option>
          </select>

          {isSpeechSynthesisSupported() && (
            <button
              type="button"
              onClick={onToggleVoiceReply}
              className={`h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap ${
                voiceReplyEnabled
                  ? 'border-indigo-600 bg-indigo-600/10 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
              }`}
            >
              {voiceReplyEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
              <span>Spoken reply</span>
            </button>
          )}
        </div>
      </div>

      {/* Recorder Panel */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 sm:p-8 flex flex-col items-center text-center">
        <button
          type="button"
          onClick={recording ? stopRecording : startRecording}
          aria-label={recording ? 'Stop recording' : 'Start recording'}
          className={`h-24 w-24 rounded-full flex items-center justify-center transition-all shadow-lg ${
            recording
              ? 'bg-rose-600 hover:bg-rose-500 text-white scale-105'
              : 'bg-indigo-600 hover:bg-indigo-500 text-white'
          }`}
        >
          {recording ? <MicOff className="h-9 w-9" /> : <Mic className="h-9 w-9" />}
        </button>

        <p className="mt-5 text-base font-semibold text-slate-900 dark:text-white">
          {recording ? 'Listening... tap to stop' : 'Tap the microphone to start speaking'}
        </p>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-md">
          Example: “Monday ko 11 baje doctor ke paas jana hai, aur sham ko 6 baje gym jana hai.”
        </p>

        {!supported && (
          <p className="mt-4 text-xs text-amber-600 dark:text-amber-400">
            Speech recognition requires a Chromium-based or Safari browser. You can still type or paste a transcript below.
          </p>
        )}

        {micError && (
          <p role="alert" className="mt-4 text-xs text-rose-600 dark:text-rose-400">
            {micError}
          </p>
        )}
      </section>

      {/* Editable Transcript */}
      <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor="voice-transcript"
            className="text-sm font-semibold text-slate-900 dark:text-white"
          >
            Editable transcript
          </label>
          {transcript && (
            <button
              type="button"
              onClick={() => setTranscript('')}
              className="text-xs text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
            >
              Clear text
            </button>
          )}
        </div>

        <textarea
          id="voice-transcript"
          rows={4}
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          placeholder="Your spoken words will appear here. Edit any word before extracting tasks..."
          className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#0b0e14] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />

        {error && (
          <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="button"
            disabled={sending || !transcript.trim()}
            onClick={handleAnalyze}
            className="h-10 px-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
          >
            <Send className="h-4 w-4" />
            <span>{sending ? 'Extracting tasks...' : 'Extract & Preview Tasks'}</span>
          </button>
        </div>
      </section>

      {/* Latest AI Response & Confirmation */}
      {lastAssistantMsg && (
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#111620] p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Assistant response
            </h3>
            {isSpeechSynthesisSupported() && (
              <button
                type="button"
                onClick={() => speakText(lastAssistantMsg.content, lastAssistantMsg.language)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Volume2 className="h-3.5 w-3.5" />
                <span>Play audio</span>
              </button>
            )}
          </div>
          <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
            {lastAssistantMsg.content}
          </p>
          <ActionConfirmCard
            message={lastAssistantMsg}
            existingTasks={tasks}
            onApprove={onApproveAction}
            onCancel={onCancelAction}
          />
        </section>
      )}
    </div>
  );
}
