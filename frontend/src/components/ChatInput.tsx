import { KeyboardEvent, useRef } from 'react';

interface ChatInputProps {
  value: string;
  onChange: (val: string) => void;
  onSend: () => void;
  disabled: boolean;
}

const MAX_CHARS = 1000;

export default function ChatInput({ value, onChange, onSend, disabled }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!disabled && value.trim()) onSend();
    }
  };

  return (
    <div className="input-bar">
      <div className="input-wrapper">
        <textarea
          ref={textareaRef}
          className="chat-textarea"
          rows={2}
          placeholder="Ask a question about banking data… (Enter to send)"
          value={value}
          maxLength={MAX_CHARS}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <div className="input-footer">
          <span className={`char-count ${value.length > MAX_CHARS * 0.9 ? 'near-limit' : ''}`}>
            {value.length}/{MAX_CHARS}
          </span>
          <button
            className="send-btn"
            onClick={onSend}
            disabled={disabled || !value.trim()}
          >
            {disabled ? 'Thinking…' : 'Send'}
          </button>
        </div>
      </div>
    </div>
  );
}
