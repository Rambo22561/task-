import { FormEvent, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Trash2, Volume2 } from 'lucide-react';
import { ChatMessage, LanguageCode, Task } from '../types';
import { ActionConfirmCard } from '../components/ActionConfirmCard';
import {
  getSpeechRecognition,
  isSpeechSynthesisSupported,
  speakText,
  SpeechRecognitionLike,
} from '../services/voice/voiceService';

interface AiChatScreenProps {
  messages: ChatMessage[];
  tasks: Task[];
  sending: boolean;
  error: string | null;
  language: LanguageCode;
  onSendMessage: (text: string) => Promise<unknown>;
  onApproveAction: (messageId: string) => void;
  onCancelAction: (messageId: string) => void;
  onClearHistory: () => void;
  onClearError: () => void;
}

const QUICK_PROMPTS = [
  'Tomorrow at 9 AM university, 2 PM assignment, and 7 PM project work.',
  'Kal mujhe 9 baje university jana hai aur 4 baje assignment complete karna hai.',
  'Aaj mere kitne tasks hain?',
  'Plan my schedule for tomorrow and check for conflicts.',
];

export function AiChatScreen({
  messages,
  tasks,
  sending,
  error,
  language,
  onSendMessage,
  onApproveAction,
  onCancelAction,
  onClearHistory,
  onClearError,
}: AiChatScreenProps) {
  const [input, setInput] = useState('');
  const [recording, setRecording] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim() || sending) return;
    const text = input;
    setInput('');
    await onSendMessage(text);
  };

  const toggleMic = () => {
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }

    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      setInput((prev) => prev);
      return;
    }

    const recognition = new Recognition();
    recognition.lang = language === 'ur' ? 'ur-PK' : language === 'ur-rom' ? 'en-PK' : 'en-US';
    recognition.continuous = false;
    recognition.interimResults = true;

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
      }
      setInput(transcript.trim());
    };
    recognition.onerror = () => setRecording(false);
    recognition.onend = () => setRecording(false);

    recognitionRef.current = recognition;
    setRecording(true);
    recognition.start();
  };

  return (
    <div className="animate-janan-in flex flex-col h-[calc(100vh-10.5rem)] lg:h-[calc(100vh-8.5rem)] max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800/80 shrink-0">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            AI Assistant
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            English <span aria-hidden="true">·</span> Roman Urdu <span aria-hidden="true">·</span> Urdu
          </p>
        </div>
        {messages.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear chat</span>
          </button>
        )}
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5">
        {messages.length === 0 ? (
          <div className="py-6 space-y-6">
            <div>
              <p className="text-base font-semibold text-slate-900 dark:text-white">
                Tell JANAN AI what you need to do
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-xl">
                Describe multiple tasks in one sentence, reschedule an existing task, ask what is pending today, or request a daily schedule.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSendMessage(prompt)}
                  className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] hover:border-indigo-500/60 transition-colors text-sm text-slate-700 dark:text-slate-200"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] sm:max-w-[78%] ${isUser ? 'text-right' : 'text-left'}`}>
                  <div
                    className={`rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {msg.content}
                  </div>

                  {!isUser && (
                    <>
                      <ActionConfirmCard
                        message={msg}
                        existingTasks={tasks}
                        onApprove={onApproveAction}
                        onCancel={onCancelAction}
                      />
                      {isSpeechSynthesisSupported() && (
                        <button
                          type="button"
                          onClick={() => speakText(msg.content, msg.language)}
                          className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>Read aloud</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}

        {sending && (
          <div className="flex justify-start">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111620] px-4 py-3 text-sm text-slate-500 dark:text-slate-400">
              Thinking and checking your schedule...
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs text-rose-700 dark:text-rose-300 flex items-center justify-between gap-3"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onClearError}
              className="underline font-medium shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-end gap-2 shrink-0"
      >
        <button
          type="button"
          onClick={toggleMic}
          disabled={!getSpeechRecognition()}
          aria-label={recording ? 'Stop voice recording' : 'Start voice recording'}
          title={
            getSpeechRecognition()
              ? recording
                ? 'Stop recording'
                : 'Speak message'
              : 'Voice input not supported in this browser'
          }
          className={`h-11 w-11 shrink-0 rounded-xl border flex items-center justify-center transition-colors disabled:opacity-40 ${
            recording
              ? 'border-rose-500 bg-rose-600 text-white'
              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111620] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          {recording ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        <textarea
          rows={1}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder={
            recording
              ? 'Listening... speak clearly'
              : 'Type or speak tasks in English, Roman Urdu, or Urdu...'
          }
          className="flex-1 min-h-[44px] max-h-32 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#111620] text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
        />

        <button
          type="submit"
          disabled={sending || !input.trim()}
          aria-label="Send message"
          className="h-11 px-4 shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium transition-colors"
        >
          <Send className="h-4 w-4" />
          <span className="hidden sm:inline">Send</span>
        </button>
      </form>
    </div>
  );
}
