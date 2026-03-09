"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Textarea } from "@/src/components/ui/textarea";
import { api } from "@/src/lib/api-client";

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
}

const EVERYONE_ENTRY: User = {
  id: "everyone",
  name: "Everyone",
  email: "",
  role: "Broadcast to all",
};

interface MentionInputProps {
  value: string;
  onChange: (value: string) => void;
  onMentionsChange: (ids: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  currentUserId?: string;
}

export function MentionInput({
  value,
  onChange,
  onMentionsChange,
  placeholder,
  disabled,
  currentUserId,
}: MentionInputProps) {
  const [suggestions, setSuggestions] = useState<User[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mentionQuery, setMentionQuery] = useState("");
  const [mentionStart, setMentionStart] = useState(-1);
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fetchRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hasMentions = selectedUserIds.length > 0;

  const fetchUsers = useCallback((query: string) => {
    api
      .get<User[]>(`/api/users/search?q=${encodeURIComponent(query)}&limit=8`)
      .then((res) => {
        const users = (res.data ?? []).filter((u) => u.id !== currentUserId);
        const everyoneMatches =
          query === "" ||
          "everyone".startsWith(query.toLowerCase());
        if (everyoneMatches) {
          setSuggestions([EVERYONE_ENTRY, ...users.filter((u) => u.id !== "everyone")]);
        } else {
          setSuggestions(users);
        }
      })
      .catch(() => setSuggestions([]));
  }, [currentUserId]);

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
      fetchRef.current = setTimeout(() => fetchUsers(query), 200);
    } else {
      setShowSuggestions(false);
      setSuggestions([]);
    }

    onChange(newValue);
  };

  const selectUser = (user: User) => {
    const before = value.slice(0, mentionStart);
    const after = value.slice(mentionStart + mentionQuery.length + 1);
    const newValue = `${before}@${user.name} ${after}`;
    const newIds = [...new Set([...selectedUserIds, user.id])];
    setSelectedUserIds(newIds);
    onMentionsChange(newIds);
    setShowSuggestions(false);
    onChange(newValue);
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  useEffect(() => {
    return () => {
      if (fetchRef.current) clearTimeout(fetchRef.current);
    };
  }, []);

  useEffect(() => {
    if (value === "") {
      setSelectedUserIds([]);
      onMentionsChange([]);
    }
  }, [value, onMentionsChange]);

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
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setShowSuggestions(false);
          }
        }}
      />
      {!hasMentions && value.length > 0 && (
        <p className="text-xs text-muted-foreground mt-1">
          Type @ to mention someone
        </p>
      )}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute bottom-full left-0 mb-1 w-72 bg-popover border border-border rounded-lg shadow-lg z-50 overflow-hidden max-h-64 overflow-y-auto">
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
              <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-xs font-semibold text-primary">
                {user.id === "everyone"
                  ? "👥"
                  : user.name
                      .split(" ")
                      .map((n) => n[0] ?? "")
                      .join("")
                      .toUpperCase()
                      .slice(0, 2)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{user.name}</p>
                <p className="text-xs text-muted-foreground truncate">
                  {user.id === "everyone" ? "Broadcast to all" : user.role.replace(/_/g, " ")}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export type { MentionInputProps };
