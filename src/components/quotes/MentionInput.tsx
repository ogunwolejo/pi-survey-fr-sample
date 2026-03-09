"use client";

import { useState, useRef, useEffect } from "react";
import { Textarea } from "@/src/components/ui/textarea";
import { api } from "@/src/lib/api-client";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

interface MentionInputProps {
  value: string;
  onChange: (value: string, mentionUserIds: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  currentUserId?: string;
}

export function MentionInput({ value, onChange, placeholder, disabled, currentUserId }: MentionInputProps) {
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionStart, setMentionStart] = useState(-1);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fetchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleChange = (newValue: string) => {
    const cursorPos = textareaRef.current?.selectionStart ?? newValue.length;
    const textBefore = newValue.slice(0, cursorPos);
    const atMatch = /@(\w*)$/.exec(textBefore);

    if (atMatch) {
      const query = atMatch[1] ?? "";
      setMentionQuery(query);
      setMentionStart(cursorPos - atMatch[0].length);
      setShowSuggestions(true);

      if (fetchRef.current) clearTimeout(fetchRef.current);
      fetchRef.current = setTimeout(() => {
        api
          .get<User[]>(`/api/users/search?q=${encodeURIComponent(query)}&limit=8`)
          .then((res) => setSuggestions((res.data ?? []).filter((u) => u.id !== currentUserId)))
          .catch(() => setSuggestions([]));
      }, 200);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }

    onChange(newValue, selectedUserIds);
  };

  const selectUser = (user: User) => {
    const before = value.slice(0, mentionStart);
    const after = value.slice(mentionStart + mentionQuery.length + 1);
    const newValue = `${before}@${user.name} ${after}`;
    const newIds = [...selectedUserIds, user.id];
    setSelectedUserIds(newIds);
    setShowSuggestions(false);
    onChange(newValue, newIds);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  useEffect(() => {
    return () => {
      if (fetchRef.current) clearTimeout(fetchRef.current);
    };
  }, []);

  return (
    <div className="relative">
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        placeholder={placeholder ?? "Write a message… type @ to mention someone"}
        disabled={disabled}
        rows={3}
        className="resize-none"
      />
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute bottom-full left-0 mb-1 w-64 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden">
          {suggestions.map((user) => (
            <button
              key={user.id}
              type="button"
              className="w-full flex items-start gap-2 px-3 py-2 text-left hover:bg-muted transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                selectUser(user);
              }}
            >
              <div>
                <p className="text-sm font-medium">{user.name}</p>
                <p className="text-xs text-muted-foreground">{user.role}</p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
