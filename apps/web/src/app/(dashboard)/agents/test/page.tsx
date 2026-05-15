"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { Bot, Send, Volume2, VolumeX, RefreshCw, User, ArrowLeft, Mic, MicOff, Phone } from "lucide-react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { getAgents, testAgent } from "@/lib/api";
import { Agent } from "@/types";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PageLoader } from "@/components/ui/loading";
import { toast } from "sonner";
import Link from "next/link";

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function AgentTestPage() {
  const searchParams = useSearchParams();
  const preselectedAgentId = searchParams.get("agentId") || "";

  const [selectedAgentId, setSelectedAgentId] = React.useState(preselectedAgentId);
  const [input, setInput] = React.useState("");
  const [messages, setMessages] = React.useState<{ role: string; content: string }[]>([]);
  const [autoTts, setAutoTts] = React.useState(true);
  const [useSarvamTts, setUseSarvamTts] = React.useState(true);
  const [isListening, setIsListening] = React.useState(false);
  const [isSpeaking, setIsSpeaking] = React.useState(false);
  const [hasStarted, setHasStarted] = React.useState(false);

  const recognitionRef = React.useRef<any>(null);
  const chatEndRef = React.useRef<HTMLDivElement>(null);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  React.useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  React.useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.onended = () => setIsSpeaking(false);
    audioRef.current.onerror = () => setIsSpeaking(false);
    return () => { audioRef.current?.pause(); };
  }, []);

  const { data: agents = [] } = useQuery({
    queryKey: ["agents"],
    queryFn: () => getAgents(),
    select: (res) => (Array.isArray(res) ? res : res.data || []) as Agent[],
  });

  const selectedAgent = agents.find((a) => a.id === selectedAgentId);

  const testMutation = useMutation({
    mutationFn: ({ message, conversation }: { message: string; conversation: { role: string; content: string }[] }) =>
      testAgent(selectedAgentId, message, conversation),
    onSuccess: (data) => {
      const response = data.response || "No response";
      setMessages((prev) => [...prev, { role: "assistant", content: response }]);
      if (autoTts) {
        speakText(response);
      }
    },
    onError: (err: any) => {
      toast.error("Test failed: " + (err?.response?.data?.message || err.message));
      setMessages((prev) => [...prev, { role: "assistant", content: "Sorry, I encountered an error. Please try again." }]);
    },
  });

  const speakText = async (text: string) => {
    if (useSarvamTts) {
      try {
        setIsSpeaking(true);
        const lang = selectedAgent?.language || "hinglish";
        const voice = selectedAgent?.voiceId || "shubh";
        const res = await fetch(`${API_URL}/sarvam/tts`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: lang, voice }),
        });
        if (!res.ok) throw new Error('TTS failed');
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        if (audioRef.current) {
          audioRef.current.src = url;
          audioRef.current.play().catch(() => {
            setIsSpeaking(false);
          });
        }
      } catch {
        fallbackSpeak(text);
      }
    } else {
      fallbackSpeak(text);
    }
  };

  const fallbackSpeak = (text: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const lang = selectedAgent?.language || "hinglish";
    utterance.lang = lang === "hi" || lang === "hinglish" ? "hi-IN" : "en-US";
    utterance.rate = 1.1;
    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeech = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = '';
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  };

  const startCall = React.useCallback(() => {
    if (!selectedAgentId || hasStarted) return;
    setHasStarted(true);
    setMessages([]);
    testMutation.mutate({ message: '', conversation: [] });
  }, [selectedAgentId, hasStarted]);

  const lastTranscriptRef = React.useRef("");
  const lastTranscriptTimeRef = React.useRef(0);

  const startListening = async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech recognition not supported in this browser. Try Chrome.");
      return;
    }

    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
    }

    try {
      await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err: any) {
      if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        toast.error("Microphone access denied. Allow mic permission in browser settings.");
      } else if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        toast.error("No microphone found. Connect a mic or use text input.");
      } else {
        toast.error("Microphone error: " + err.name + ". Use text input.");
      }
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = selectedAgent?.language === "hi" || selectedAgent?.language === "hinglish" ? "hi-IN" : "en-US";

    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => {
      setIsListening(false);
    };
    recognition.onerror = (event: any) => {
      if (event.error === "no-speech" || event.error === "aborted") return;
      if (event.error === "audio-capture") {
        toast.error("Microphone not available. Check permissions or use text input.");
      } else if (event.error === "not-allowed") {
        toast.error("Microphone access blocked. Allow mic permission in browser settings.");
      } else {
        toast.error("Speech recognition error: " + event.error);
      }
      setIsListening(false);
    };
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript?.trim();
      if (!transcript) return;

      const now = Date.now();
      if (transcript === lastTranscriptRef.current && now - lastTranscriptTimeRef.current < 5000) {
        return;
      }
      lastTranscriptRef.current = transcript;
      lastTranscriptTimeRef.current = now;

      sendMessage(transcript);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopListening = () => {
    try { recognitionRef.current?.stop(); } catch {}
    setIsListening(false);
  };

  const toggleListening = () => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  };

  const sendMessage = (text: string) => {
    if (!text.trim() || !selectedAgentId) return;
    setInput("");

    const conversation = messages
      .filter((m) => m.role !== "system")
      .map((m) => ({ role: m.role, content: m.content }));

    setMessages((prev) => [...prev, { role: "user", content: text }]);
    testMutation.mutate({ message: text, conversation });
  };

  const handleSend = () => sendMessage(input);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSpeak = (text: string) => {
    if (isSpeaking) {
      stopSpeech();
    } else {
      speakText(text);
    }
  };

  const clearChat = () => {
    stopSpeech();
    setMessages([]);
    setHasStarted(false);
    setInput("");
  };

  const agentOptions = agents.filter((a) => a.isActive).map((a) => ({ value: a.id, label: a.name }));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/agents">
          <Button variant="ghost" size="sm"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Test AI Agent</h1>
          <p className="text-sm text-gray-500 mt-1">
            Simulate a real call — AI will greet you first. Use text or voice.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Call Simulation</CardTitle>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setUseSarvamTts(!useSarvamTts)}
                  className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md transition-colors ${
                    useSarvamTts ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}
                  title="Toggle Sarvam AI voice (natural) vs browser TTS (robotic)"
                >
                  <Volume2 className="h-3 w-3" />
                  {useSarvamTts ? "Sarvam Voice" : "Browser TTS"}
                </button>
                <button
                  onClick={() => setAutoTts(!autoTts)}
                  className={`flex items-center gap-1 text-xs px-2 py-1 rounded-md transition-colors ${
                    autoTts ? "bg-blue-100 text-blue-700" : "bg-gray-100 text-gray-500"
                  }`}
                  title="Toggle auto voice response"
                >
                  {autoTts ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
                  Auto-TTS
                </button>
                {selectedAgent && (
                  <Badge variant="default" size="sm">{selectedAgent.language}</Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              <div className="h-[400px] overflow-y-auto space-y-3 mb-4 pr-2">
                {messages.length === 0 && !testMutation.isPending && (
                  <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
                    <Phone className="h-12 w-12 mb-3 opacity-30" />
                    <p className="text-sm">Select an agent and click "Start Call"</p>
                    <p className="text-xs mt-1">The AI will greet you like a real call</p>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[80%] rounded-xl px-4 py-3 ${
                      msg.role === "user"
                        ? "bg-blue-600 text-white rounded-br-sm"
                        : "bg-gray-100 text-gray-900 rounded-bl-sm"
                    }`}>
                      <div className="flex items-center gap-2 mb-1">
                        {msg.role === "user" ? (
                          <User className="h-3.5 w-3.5 opacity-70" />
                        ) : (
                          <Bot className="h-3.5 w-3.5 opacity-70" />
                        )}
                        <span className="text-xs font-medium opacity-70">
                          {msg.role === "user" ? "You" : selectedAgent?.name || "AI Agent"}
                        </span>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                      {msg.role === "assistant" && (
                        <button
                          onClick={() => handleSpeak(msg.content)}
                          className="mt-2 text-xs flex items-center gap-1 opacity-60 hover:opacity-100 transition-opacity"
                        >
                          {isSpeaking ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                          {isSpeaking ? "Stop" : "Hear it"}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {testMutation.isPending && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-xl px-4 py-3 rounded-bl-sm">
                      <div className="flex items-center gap-2">
                        <Bot className="h-3.5 w-3.5 text-gray-400" />
                        <div className="flex gap-1">
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                          <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>

              {hasStarted ? (
                <div className="flex gap-2">
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="Type your response or use mic..."
                    disabled={!selectedAgentId || testMutation.isPending}
                    className="flex-1 h-10 rounded-lg border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-gray-50"
                  />
                  <Button
                    variant={isListening ? "danger" : "outline"}
                    onClick={toggleListening}
                    disabled={!selectedAgentId || testMutation.isPending}
                    size="icon"
                    title={isListening ? "Stop recording" : "Start voice input"}
                  >
                    {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                  </Button>
                  <Button onClick={handleSend} disabled={!selectedAgentId || !input.trim() || testMutation.isPending} size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" onClick={clearChat} size="icon" title="End call and start over">
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  className="w-full"
                  size="lg"
                  onClick={startCall}
                  disabled={!selectedAgentId || testMutation.isPending}
                >
                  <Phone className="h-5 w-5 mr-2" />
                  Start Call
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Agent Config</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Select
                label="Select Agent"
                value={selectedAgentId}
                onValueChange={(v) => { setSelectedAgentId(v); clearChat(); }}
                options={agentOptions}
                placeholder="Choose an agent"
              />

              {selectedAgent && (
                <>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-500">Language</span>
                      <span className="font-medium">{selectedAgent.language}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">TTS</span>
                      <span className="font-medium">{selectedAgent.ttsProvider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Voice</span>
                      <span className="font-medium">{selectedAgent.voiceId || "shubh"}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">STT</span>
                      <span className="font-medium">{selectedAgent.sttProvider}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-500">Temp</span>
                      <span className="font-medium">{selectedAgent.temperature}</span>
                    </div>
                  </div>

                  {selectedAgent.description && (
                    <p className="text-xs text-gray-500 pt-2 border-t border-gray-100">
                      {selectedAgent.description}
                    </p>
                  )}
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Voice Test</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <p className="text-gray-600">
                Click "Start Call" — AI will greet you. Use mic or type to respond.
              </p>
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${isListening ? "bg-red-500 animate-pulse" : "bg-gray-300"}`} />
                {isListening ? "Listening..." : "Mic idle"}
              </div>
              <div className="flex items-center gap-2 text-xs">
                <span className={`w-2 h-2 rounded-full ${isSpeaking ? "bg-blue-500 animate-pulse" : "bg-gray-300"}`} />
                {isSpeaking ? "Sarvam voice playing..." : "TTS idle"}
              </div>
              {useSarvamTts && (
                <Badge variant="default" size="sm" className="mt-1">Sarvam AI Voice Active</Badge>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}