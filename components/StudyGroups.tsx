
import React, { useState } from 'react';
import { Users, Send, Bot, Hash, Plus, MessageSquare } from 'lucide-react';
import { ChatMessage, StudyGroup } from '../types';
import { chatWithKo } from '../services/geminiService';

const MOCK_GROUPS: StudyGroup[] = [
  { id: '1', name: 'JEE Advanced Warriors', examGoal: 'JEE', members: 124, description: 'Serious prep for JEE Advanced physics and maths.', lastActive: '2m ago' },
  { id: '2', name: 'NEET Biology Focus', examGoal: 'NEET', members: 89, description: 'Active recall and diagram discussions for NCERT Biology.', lastActive: '5m ago' },
  { id: '3', name: 'UPSC Aspirants India', examGoal: 'UPSC', members: 56, description: 'Daily current affairs and ethics debates.', lastActive: '15m ago' },
];

const StudyGroups: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<StudyGroup | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      sender: 'You',
      text: input,
      timestamp: Date.now(),
    };

    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');

    if (currentInput.toLowerCase().includes('@ko')) {
      setIsLoading(true);
      try {
        const result = await chatWithKo(currentInput.replace('@ko', '').trim(), messages.map(m => ({ role: m.role as any, text: m.text })));
        const aiMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'model',
          sender: 'Ko (AI Tutor)',
          text: result.text,
          timestamp: Date.now(),
        };
        setMessages(prev => [...prev, aiMsg]);
      } catch (err) {
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    }
  };

  if (!selectedGroup) {
    return (
      <div className="space-y-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold">Study Hub</h1>
            <p className="text-zinc-400">Collaborate with fellow warriors and AI mentors.</p>
          </div>
          <button className="bg-cyan-600 hover:bg-cyan-500 text-white px-6 py-2 rounded-lg font-bold flex items-center gap-2 transition-all">
            <Plus size={20} /> Create Group
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {MOCK_GROUPS.map(group => (
            <div 
              key={group.id}
              onClick={() => setSelectedGroup(group)}
              className="card-glass p-6 rounded-2xl border border-zinc-800 hover:border-cyan-500/50 cursor-pointer transition-all group"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-zinc-800 rounded-lg flex items-center justify-center text-cyan-500 group-hover:bg-cyan-500 group-hover:text-white transition-colors">
                  <Hash size={20} />
                </div>
                <span className="text-[10px] bg-cyan-500/10 text-cyan-400 px-2 py-1 rounded-full font-bold uppercase tracking-wider">{group.examGoal}</span>
              </div>
              <h3 className="text-xl font-bold mb-2">{group.name}</h3>
              <p className="text-zinc-500 text-sm mb-6 line-clamp-2">{group.description}</p>
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span className="flex items-center gap-1"><Users size={12} /> {group.members} members</span>
                <span>Active {group.lastActive}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-160px)] card-glass rounded-2xl border border-zinc-800 overflow-hidden">
      <div className="p-4 border-b border-zinc-800 flex items-center justify-between bg-zinc-900/30">
        <div className="flex items-center gap-3">
          <button onClick={() => setSelectedGroup(null)} className="text-zinc-500 hover:text-white">
            <Plus className="rotate-45" size={24} />
          </button>
          <div>
            <h3 className="font-bold">{selectedGroup.name}</h3>
            <p className="text-xs text-cyan-500 font-medium">Ko is active in this group</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex -space-x-2">
            {[1, 2, 3].map(i => (
              <img key={i} src={`https://i.pravatar.cc/100?u=${i}`} className="w-8 h-8 rounded-full border-2 border-zinc-900" />
            ))}
          </div>
          <span className="text-xs text-zinc-500">+{selectedGroup.members - 3}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-zinc-500 space-y-2">
            <MessageSquare size={48} className="opacity-10" />
            <p>Start a discussion. Mention <span className="text-cyan-500 font-bold">@Ko</span> for AI help.</p>
          </div>
        )}
        {messages.map(msg => (
          <div key={msg.id} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className="flex items-center gap-2 mb-1 px-1">
              <span className={`text-[10px] font-bold uppercase tracking-widest ${msg.role === 'model' ? 'text-cyan-500' : 'text-zinc-500'}`}>
                {msg.sender}
              </span>
            </div>
            <div className={`p-3 rounded-xl max-w-[80%] text-sm ${
              msg.role === 'user' ? 'bg-cyan-600 text-white rounded-tr-none' : 'bg-zinc-800 text-zinc-300 rounded-tl-none border border-zinc-700'
            }`}>
              {msg.text}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 text-cyan-500/50 italic text-xs">
            <Bot size={14} className="animate-bounce" /> Ko is typing...
          </div>
        )}
      </div>

      <div className="p-4 bg-zinc-900/50 flex gap-2">
        <input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask something or use @Ko..."
          className="flex-1 bg-zinc-800 border-none rounded-lg px-4 py-2 text-sm outline-none focus:ring-1 focus:ring-cyan-500/50"
        />
        <button 
          onClick={handleSend}
          className="bg-cyan-600 hover:bg-cyan-500 p-2 rounded-lg transition-all"
        >
          <Send size={20} />
        </button>
      </div>
    </div>
  );
};

export default StudyGroups;
