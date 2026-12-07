import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Clipboard,
  Code2,
  CornerDownLeft,
  Lightbulb,
  LoaderCircle,
  RefreshCw,
  Send,
  Sparkles,
  WandSparkles,
} from 'lucide-react';
import axiosClient from '../utils/axiosClient';

const QUICK_PROMPTS = [
  { label: 'Give me a hint', prompt: 'Give me a small hint for this problem without revealing the full solution.', icon: Lightbulb },
  { label: 'Review my code', prompt: 'Review my current editor code. Find bugs and explain exactly what I should change.', icon: Code2 },
  { label: 'Optimal approach', prompt: 'Explain the optimal approach for this problem, including its time and space complexity.', icon: Sparkles },
  { label: 'Edge cases', prompt: 'What important edge cases should I test for this problem?', icon: WandSparkles },
];

function InlineMarkdown({ text }) {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={index}
          className="rounded-md border border-blue-400/15 bg-blue-400/10 px-1.5 py-0.5 font-mono text-[0.9em] text-blue-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-semibold text-zinc-100">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function MarkdownText({ text }) {
  const lines = text.replace(/\r/g, '').split('\n');
  const blocks = [];
  let paragraph = [];
  let listItems = [];
  let listType = null;

  const flushParagraph = () => {
    if (paragraph.length) {
      blocks.push({ type: 'paragraph', content: paragraph.join(' ') });
      paragraph = [];
    }
  };

  const flushList = () => {
    if (listItems.length) {
      blocks.push({ type: listType, items: listItems });
      listItems = [];
      listType = null;
    }
  };

  lines.forEach((line) => {
    const trimmed = line.trim();
    const bulletMatch = trimmed.match(/^[-*]\s+(.+)/);
    const numberedMatch = trimmed.match(/^\d+[.)]\s+(.+)/);
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)/);
    const quoteMatch = trimmed.match(/^>\s?(.*)/);

    if (!trimmed) {
      flushParagraph();
      flushList();
      return;
    }

    if (bulletMatch || numberedMatch) {
      flushParagraph();
      const nextType = bulletMatch ? 'unordered' : 'ordered';
      if (listType && listType !== nextType) flushList();
      listType = nextType;
      listItems.push(bulletMatch ? bulletMatch[1] : numberedMatch[1]);
      return;
    }

    flushList();
    if (headingMatch) {
      flushParagraph();
      blocks.push({ type: 'heading', level: headingMatch[1].length, content: headingMatch[2] });
      return;
    }
    if (quoteMatch) {
      flushParagraph();
      blocks.push({ type: 'quote', content: quoteMatch[1] });
      return;
    }
    paragraph.push(trimmed);
  });

  flushParagraph();
  flushList();

  return (
    <div className="space-y-3 text-[13px] leading-6 text-zinc-300">
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          const headingClass = block.level === 1 || block.level === 2
            ? 'text-[15px] font-semibold text-zinc-100'
            : 'text-sm font-semibold text-zinc-100';
          return <h4 key={index} className={headingClass}><InlineMarkdown text={block.content} /></h4>;
        }
        if (block.type === 'unordered' || block.type === 'ordered') {
          const ListTag = block.type === 'unordered' ? 'ul' : 'ol';
          return (
            <ListTag key={index} className={`space-y-1.5 pl-5 ${block.type === 'unordered' ? 'list-disc marker:text-blue-400' : 'list-decimal marker:text-blue-300'}`}>
              {block.items.map((item, itemIndex) => (
                <li key={itemIndex} className="pl-1"><InlineMarkdown text={item} /></li>
              ))}
            </ListTag>
          );
        }
        if (block.type === 'quote') {
          return <blockquote key={index} className="border-l-2 border-blue-500/60 pl-3 italic text-zinc-400"><InlineMarkdown text={block.content} /></blockquote>;
        }
        return <p key={index}><InlineMarkdown text={block.content} /></p>;
      })}
    </div>
  );
}

function CodeBlock({ code, language }) {
  const [copied, setCopied] = useState(false);

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch (error) {
      console.error('Unable to copy code:', error);
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-white/10 bg-[#08090d]">
      <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.035] px-3 py-2">
        <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-zinc-400">
          <Code2 size={13} className="text-blue-300" />
          {language || 'Code'}
        </div>
        <button
          type="button"
          onClick={copyCode}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100"
          aria-label="Copy code"
        >
          {copied ? <Check size={13} className="text-emerald-400" /> : <Clipboard size={13} />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="max-h-[420px] overflow-auto p-4 text-[12px] leading-6 text-zinc-200 [tab-size:2]">
        <code>{code.replace(/^\n|\n$/g, '')}</code>
      </pre>
    </div>
  );
}

function AssistantContent({ text }) {
  const segments = useMemo(() => {
    const result = [];
    const codePattern = /```([^\n`]*)\n?([\s\S]*?)```/g;
    let lastIndex = 0;
    let match;

    while ((match = codePattern.exec(text)) !== null) {
      if (match.index > lastIndex) {
        result.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      result.push({ type: 'code', language: match[1].trim(), value: match[2] });
      lastIndex = codePattern.lastIndex;
    }

    if (lastIndex < text.length) {
      result.push({ type: 'text', value: text.slice(lastIndex) });
    }
    if (!result.length) result.push({ type: 'text', value: text });
    return result;
  }, [text]);

  return (
    <div className="min-w-0">
      {segments.map((segment, index) => segment.type === 'code'
        ? <CodeBlock key={index} code={segment.value} language={segment.language} />
        : <MarkdownText key={index} text={segment.value} />)}
    </div>
  );
}

function ChatAi({ problem, code, language }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [requestError, setRequestError] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isSending]);

  const sendMessage = async (messageText) => {
    const cleanMessage = messageText.trim();
    if (!cleanMessage || isSending) return;

    const userMessage = { id: `${Date.now()}-user`, role: 'user', text: cleanMessage };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setDraft('');
    setRequestError('');
    setIsSending(true);

    // Include the message just sent. React state updates are asynchronous, so
    // sending `messages` here would omit the user's latest prompt.
    const conversation = nextMessages.map(({ role, text }) => ({
      role,
      parts: [{ text }],
    }));

    try {
      const response = await axiosClient.post('/ai/chat', {
        messages: conversation,
        title: problem?.title || 'Current DSA problem',
        description: problem?.description || '',
        testCases: problem?.visibleTestCases || [],
        startCode: problem?.startCode || [],
        currentCode: code || '',
        language: language || 'cpp',
      });

      const answer = response.data?.message?.trim();
      if (!answer) throw new Error('The AI returned an empty response. Please try again.');

      setMessages((previous) => [
        ...previous,
        { id: `${Date.now()}-model`, role: 'model', text: answer },
      ]);
    } catch (error) {
      console.error('AI chat request failed:', error);
      const message = error.response?.data?.message || error.message || 'Unable to reach the AI assistant.';
      setRequestError(message);
      setMessages((previous) => [
        ...previous,
        {
          id: `${Date.now()}-error`,
          role: 'model',
          text: 'I could not complete that request. Please check your connection and try again.',
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
      textareaRef.current?.focus();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    sendMessage(draft);
  };

  const clearConversation = () => {
    if (isSending) return;
    setMessages([]);
    setRequestError('');
    setDraft('');
  };

  const showWelcome = messages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#090a0f] text-zinc-100">
      <div className="flex min-h-0 flex-1 flex-col">
        {showWelcome ? (
          <div className="flex-1 overflow-y-auto px-5 pb-5 pt-7">
            <div className="mx-auto flex max-w-sm flex-col items-center text-center">
              <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-blue-400/25 bg-gradient-to-br from-blue-500/20 to-cyan-500/10 shadow-[0_12px_45px_rgba(37,99,235,0.16)]">
                <Bot size={29} className="text-blue-300" />
                <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-[#090a0f] bg-emerald-400">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-950" />
                </span>
              </div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-blue-300">Your DSA copilot</p>
              <h3 className="text-xl font-semibold tracking-tight text-white">Let's crack this problem.</h3>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Ask for a hint, get your code reviewed, or explore a faster approach. I can see the current problem and your editor code.
              </p>
              {problem?.title && (
                <div className="mt-4 max-w-full rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs text-zinc-300">
                  <span className="text-zinc-500">Working on</span> <span className="font-medium text-zinc-200">{problem.title}</span>
                </div>
              )}
            </div>

            <div className="mx-auto mt-8 max-w-md">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Try asking</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {QUICK_PROMPTS.map((item) => {
                  const PromptIcon = item.icon;
                  return (
                  <button
                    type="button"
                    key={item.label}
                    onClick={() => sendMessage(item.prompt)}
                    disabled={isSending}
                    className="group flex min-h-[62px] items-center gap-3 rounded-xl border border-white/[0.08] bg-white/[0.025] px-3.5 py-3 text-left transition hover:border-blue-400/35 hover:bg-blue-500/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-300 transition group-hover:bg-blue-500/20">
                      <PromptIcon size={16} />
                    </span>
                    <span className="text-xs font-medium text-zinc-300 group-hover:text-white">{item.label}</span>
                  </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-5">
            {messages.map((message) => (
              <div key={message.id} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                {message.role !== 'user' && (
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-blue-300">
                    <Sparkles size={15} />
                  </div>
                )}
                <div className={`min-w-0 max-w-[88%] ${message.role === 'user' ? 'rounded-2xl rounded-tr-md border border-blue-400/20 bg-blue-600/20 px-4 py-3 text-sm leading-6 text-blue-50' : 'pt-0.5'}`}>
                  {message.role === 'user' ? (
                    <p className="whitespace-pre-wrap break-words">{message.text}</p>
                  ) : (
                    <div className={message.isError ? 'rounded-xl border border-rose-400/20 bg-rose-400/5 p-3 text-rose-200' : ''}>
                      <AssistantContent text={message.text} />
                    </div>
                  )}
                </div>
                {message.role === 'user' && (
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-xs font-semibold text-zinc-300">
                    You
                  </div>
                )}
              </div>
            ))}
            {isSending && (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-400/20 bg-blue-500/10 text-blue-300">
                  <Sparkles size={15} />
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.035] px-4 py-3">
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <LoaderCircle size={14} className="animate-spin text-blue-300" />
                    Thinking through your problem...
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      <div className="shrink-0 border-t border-white/[0.08] bg-[#0c0d13] px-3 pb-3 pt-3 sm:px-4">
        {requestError && (
          <div className="mb-2 flex items-center justify-between gap-3 rounded-lg border border-rose-400/20 bg-rose-400/[0.06] px-3 py-2 text-xs text-rose-200">
            <span className="min-w-0 truncate">{requestError}</span>
            <button type="button" onClick={() => setRequestError('')} className="shrink-0 text-rose-200/70 hover:text-rose-100">Dismiss</button>
          </div>
        )}
        <form onSubmit={handleSubmit} className="rounded-2xl border border-white/10 bg-[#171922] p-2 shadow-[0_10px_35px_rgba(0,0,0,0.22)] transition focus-within:border-blue-400/40 focus-within:ring-2 focus-within:ring-blue-500/10">
          <textarea
            ref={textareaRef}
            rows={2}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault();
                handleSubmit(event);
              }
            }}
            placeholder="Ask about the approach, your code, or an edge case..."
            className="max-h-32 min-h-[48px] w-full resize-none bg-transparent px-2 py-2 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-500"
            disabled={isSending}
            aria-label="Message the DSA copilot"
          />
          <div className="flex items-center justify-between gap-2 px-1 pb-0.5">
            <div className="flex items-center gap-2 text-[10px] text-zinc-500">
              <span className="inline-flex items-center gap-1"><CornerDownLeft size={11} /> Enter to send</span>
              <span className="text-zinc-700">•</span>
              <span>Shift + Enter for new line</span>
            </div>
            <div className="flex items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={clearConversation}
                  disabled={isSending}
                  title="Start a new chat"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-white/10 hover:text-zinc-200 disabled:opacity-40"
                >
                  <RefreshCw size={14} />
                </button>
              )}
              <button
                type="submit"
                disabled={!draft.trim() || isSending}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-950/40 transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:bg-zinc-700 disabled:text-zinc-500 disabled:shadow-none"
                aria-label="Send message"
              >
                {isSending ? <LoaderCircle size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
          </div>
        </form>
        <p className="mt-2 text-center text-[10px] text-zinc-600">AI can make mistakes. Verify solutions before submitting.</p>
      </div>
    </div>
  );
}

export default ChatAi;
