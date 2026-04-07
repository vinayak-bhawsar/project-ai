import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Loader2, Brain, Zap, BookOpen, RefreshCw, Copy, CheckCircle, AlertCircle } from "lucide-react";
import { useGenerateStudyNotes, getGenerateStudyNotesQueryKey } from "@workspace/api-client-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

function TypingText({ text, speed = 15 }: { text: string; speed?: number }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let i = 0;
    setDisplayedText("");
    const interval = setInterval(() => {
      setDisplayedText((prev) => prev + text.charAt(i));
      i++;
      if (i >= text.length) clearInterval(interval);
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return <span className="whitespace-pre-wrap">{displayedText}</span>;
}

function AgentBadge({ type, status }: { type: 'Researcher' | 'Writer', status: string }) {
  const isRunning = status === 'running';
  const isDone = status === 'done';
  const isError = status === 'error';
  const isIdle = status === 'idle';

  return (
    <div className="flex items-center gap-2 bg-background/50 border border-border px-3 py-1.5 rounded-full shadow-sm backdrop-blur-md">
      <div className="flex items-center justify-center w-5 h-5">
        {isRunning && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
        {isDone && <CheckCircle className="w-4 h-4 text-green-500" />}
        {isError && <AlertCircle className="w-4 h-4 text-destructive" />}
        {isIdle && <div className="w-2 h-2 rounded-full bg-muted-foreground/50" />}
      </div>
      <span className="text-xs font-medium tracking-wide uppercase text-foreground/80">{type}</span>
      <div className="h-3 w-px bg-border mx-1" />
      <span className="text-xs text-muted-foreground capitalize">{status}</span>
    </div>
  );
}

export default function Home() {
  const [searchTopic, setSearchTopic] = useState("");
  const [inputValue, setInputValue] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const { toast } = useToast();

  const { data, isFetching, refetch, error } = useGenerateStudyNotes(
    { topic: searchTopic },
    { query: { enabled: !!searchTopic && isSearching, queryKey: getGenerateStudyNotesQueryKey({ topic: searchTopic }) } }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) return;
    setSearchTopic(inputValue);
    setIsSearching(true);
  };

  const handleRegenerate = () => {
    refetch();
  };

  const copyToClipboard = () => {
    if (data?.notes) {
      navigator.clipboard.writeText(data.notes);
      toast({
        title: "Copied to clipboard",
        description: "The notes have been copied to your clipboard.",
      });
    }
  };

  // Loading messages rotation
  const loadingMessages = ["Analyzing topic...", "Fetching knowledge...", "Generating notes..."];
  const [loadingMessageIndex, setLoadingMessageIndex] = useState(0);

  useEffect(() => {
    if (isFetching) {
      const interval = setInterval(() => {
        setLoadingMessageIndex((prev) => (prev + 1) % loadingMessages.length);
      }, 2000);
      return () => clearInterval(interval);
    }
  }, [isFetching, loadingMessages.length]);

  return (
    <div className="min-h-[100dvh] w-full bg-background relative overflow-hidden flex flex-col items-center selection:bg-primary/30">
      {/* Background glow effects */}
      <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-primary/20 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] rounded-full bg-blue-500/20 blur-[120px] pointer-events-none" />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-overlay pointer-events-none" />

      {/* Main Container */}
      <div className="w-full max-w-7xl mx-auto px-4 py-8 flex flex-col flex-1 z-10">
        
        {/* Header / Search */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
          className={`w-full flex flex-col items-center transition-all duration-700 ease-in-out ${
            data || isFetching ? "mt-4 mb-8" : "mt-[25vh] mb-0"
          }`}
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="p-2.5 rounded-xl bg-primary/10 border border-primary/20 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
              <Brain className="w-6 h-6 text-primary" />
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-foreground">AI Study Workspace</h1>
          </div>

          <form onSubmit={handleSubmit} className="w-full max-w-2xl relative group">
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-primary/30 to-blue-500/30 blur-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
            <div className="relative flex items-center bg-card/80 backdrop-blur-xl border border-white/10 rounded-2xl overflow-hidden shadow-2xl transition-all duration-300 focus-within:border-primary/50 focus-within:shadow-[0_0_30px_rgba(139,92,246,0.15)]">
              <div className="pl-6 text-muted-foreground">
                <Search className="w-5 h-5" />
              </div>
              <Input 
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="What do you want to learn about?"
                className="border-0 bg-transparent h-16 text-lg px-4 focus-visible:ring-0 focus-visible:ring-offset-0 placeholder:text-muted-foreground/50"
              />
              <div className="pr-3">
                <Button 
                  type="submit" 
                  disabled={isFetching || !inputValue.trim()}
                  className="h-10 px-6 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-medium shadow-[0_0_15px_rgba(139,92,246,0.4)] transition-all"
                >
                  Study
                </Button>
              </div>
            </div>
          </form>

          {/* Status Indicators */}
          <AnimatePresence>
            {(isFetching || data) && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex items-center gap-4 mt-6"
              >
                <AgentBadge 
                  type="Researcher" 
                  status={data?.agentStatus.researcher || (isFetching ? 'running' : 'idle')} 
                />
                <AgentBadge 
                  type="Writer" 
                  status={data?.agentStatus.writer || (isFetching ? 'running' : 'idle')} 
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* Content Area */}
        <div className="flex-1 w-full relative">
          
          {/* Loading State */}
          <AnimatePresence>
            {isFetching && !data && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                <div className="relative flex items-center justify-center w-24 h-24 mb-6">
                  <div className="absolute inset-0 rounded-full border-t-2 border-primary animate-spin" style={{ animationDuration: '2s' }} />
                  <div className="absolute inset-2 rounded-full border-r-2 border-blue-400 animate-spin" style={{ animationDuration: '1.5s', animationDirection: 'reverse' }} />
                  <Brain className="w-8 h-8 text-primary animate-pulse" />
                </div>
                <motion.p 
                  key={loadingMessageIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="text-lg text-muted-foreground font-medium tracking-wide"
                >
                  {loadingMessages[loadingMessageIndex]}
                </motion.p>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Error State */}
          {error && !isFetching && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="w-full max-w-md mx-auto p-6 rounded-2xl bg-destructive/10 border border-destructive/20 text-center mt-12 backdrop-blur-md"
            >
              <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-foreground mb-2">Failed to generate notes</h3>
              <p className="text-muted-foreground mb-6">{error.message || "An unexpected error occurred."}</p>
              <Button variant="outline" onClick={() => refetch()} className="border-white/10 hover:bg-white/5">
                <RefreshCw className="w-4 h-4 mr-2" /> Try Again
              </Button>
            </motion.div>
          )}

          {/* Results Grid */}
          <AnimatePresence>
            {data && !isFetching && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-6 pb-12 items-start">
                
                {/* Left Panel: Research Agent */}
                <motion.div 
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.1, duration: 0.6, ease: "easeOut" }}
                  className="md:col-span-5 flex flex-col gap-6"
                >
                  <div className="rounded-2xl bg-card/40 border border-white/5 backdrop-blur-xl overflow-hidden shadow-xl">
                    <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-blue-400" />
                        <h2 className="font-semibold text-foreground">Research Synthesis</h2>
                      </div>
                    </div>
                    <div className="p-6 flex flex-col gap-6">
                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Topic Summary</h3>
                        <p className="text-sm text-foreground/80 leading-relaxed bg-black/20 p-4 rounded-xl border border-white/5">
                          {data.research.summary}
                        </p>
                      </div>

                      <div>
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Key Points</h3>
                        <ul className="space-y-2">
                          {data.research.key_points.map((point, i) => (
                            <li key={i} className="flex items-start gap-3 text-sm text-foreground/80 bg-black/20 p-3 rounded-lg border border-white/5">
                              <div className="min-w-1.5 min-h-1.5 mt-1.5 rounded-full bg-blue-400/80 shadow-[0_0_5px_rgba(96,165,250,0.5)]" />
                              <span className="leading-relaxed">{point}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      {data.research.books && data.research.books.length > 0 && (
                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-3">Referenced Books</h3>
                          <div className="flex flex-col gap-2">
                            {data.research.books.map((book, i) => (
                              <div key={i} className="flex flex-col p-3 rounded-lg bg-black/20 border border-white/5">
                                <span className="text-sm font-medium text-foreground">{book.title}</span>
                                <span className="text-xs text-muted-foreground">{book.author} ({book.year})</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>

                {/* Right Panel: Writer Agent */}
                <motion.div 
                  initial={{ opacity: 0, x: 30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3, duration: 0.6, ease: "easeOut" }}
                  className="md:col-span-7"
                >
                  <div className="rounded-2xl bg-card/60 border border-primary/20 backdrop-blur-xl overflow-hidden shadow-2xl relative">
                    <div className="absolute top-0 left-0 w-full h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
                    
                    <div className="px-6 py-4 border-b border-white/5 flex items-center justify-between bg-white/[0.02]">
                      <div className="flex items-center gap-3">
                        <Zap className="w-4 h-4 text-primary" />
                        <h2 className="font-semibold text-foreground">Generated Notes</h2>
                        {data.aiEnhanced && (
                          <Badge variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30 border border-primary/30 text-xs ml-2 shadow-[0_0_10px_rgba(139,92,246,0.2)]">
                            AI Enhanced
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg hover:bg-white/10" onClick={copyToClipboard} title="Copy notes">
                          <Copy className="w-4 h-4" />
                        </Button>
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-lg hover:bg-white/10" onClick={handleRegenerate} title="Regenerate">
                          <RefreshCw className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="p-8 prose prose-invert max-w-none prose-p:leading-relaxed prose-headings:text-foreground prose-a:text-primary">
                      <TypingText text={data.notes} speed={10} />
                    </div>
                  </div>
                </motion.div>

              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
