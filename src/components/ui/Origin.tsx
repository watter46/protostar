"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface OriginProps {
  onGenesis: (text: string) => void;
}

export function Origin({ onGenesis }: OriginProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [text, setText] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (text.trim()) {
      onGenesis(text.trim());
      setText("");
      setIsExpanded(false);
    }
  };

  return (
    <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50">
      <AnimatePresence mode="wait">
        {!isExpanded ? (
          <motion.button
            key="collapsed"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.8, opacity: 0 }}
            onClick={() => setIsExpanded(true)}
            className={cn(
              "flex items-center gap-2 px-6 py-3 rounded-full",
              "backdrop-blur-xl bg-space-900/80 border border-white/20",
              "text-white/90 font-medium",
              "hover:bg-space-800/80 hover:border-plasma-purple/50",
              "transition-all duration-300",
              "shadow-[0_0_30px_rgba(168,85,247,0.3)]"
            )}
          >
            <Sparkles className="w-5 h-5 text-plasma-purple" />
            <span>Genesis</span>
          </motion.button>
        ) : (
          <motion.form
            key="expanded"
            initial={{ width: 200, opacity: 0 }}
            animate={{ width: 500, opacity: 1 }}
            exit={{ width: 200, opacity: 0 }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            onSubmit={handleSubmit}
            className={cn(
              "flex items-center gap-3 px-6 py-3 rounded-full",
              "backdrop-blur-xl bg-space-900/80 border border-plasma-purple/50",
              "shadow-[0_0_40px_rgba(168,85,247,0.4)]"
            )}
          >
            <Sparkles className="w-5 h-5 text-plasma-purple flex-shrink-0" />
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => {
                if (!text.trim()) {
                  setIsExpanded(false);
                }
              }}
              placeholder="Birth a new star..."
              autoFocus
              className={cn(
                "flex-1 bg-transparent outline-none",
                "text-white/90 placeholder:text-white/40",
                "text-sm"
              )}
            />
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
