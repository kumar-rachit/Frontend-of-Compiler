import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Code2, 
  Layers, 
  Network, 
  Terminal, 
  Play, 
  Github,
  Users,
  ChevronRight,
  AlertCircle,
  Download
} from 'lucide-react';
import { Lexer } from './lib/compiler/lexer';
import { Parser } from './lib/compiler/parser';
import { AnalysisResult, Token } from './types';
import { TreeVisualizer } from './components/TreeVisualizer';

type Page = 'dashboard' | 'ide' | 'lexer' | 'parser' | 'icg';

export default function App() {
  const [currentPage, setCurrentPage] = useState<Page>('dashboard');
  const [sourceCode, setSourceCode] = useState<string>(`#include <stdio.h>

int main() {
    int a = 10;
    int b = 20;
    int arr[3];

    arr[0] = a;
    arr[1] = b;

    if (a < b) {
        a = a + arr[1];
    } else {
        b = b + arr[0];
    }

    while (a < 50) {
        a = a + 5;
    }

    return 0;
}`);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);

  const runAnalysis = () => {
    const lexer = new Lexer(sourceCode);
    const tokens = lexer.tokenize();
    
    const parser = new Parser(tokens);
    const { tree, errors, symbolTable, tac } = parser.parse();

    setAnalysis({
      tokens,
      parseTree: tree,
      symbolTable,
      threeAddressCode: tac,
      errors
    });
    setCurrentPage('lexer');
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'ide', label: 'The IDE', icon: Code2 },
    { id: 'lexer', label: 'Lexical Analyzer', icon: Layers },
    { id: 'parser', label: 'Syntax & Semantic Hub', icon: Network },
    { id: 'icg', label: 'Intermediate Code View', icon: Terminal },
  ];

  const renderContent = () => {
    switch (currentPage) {
      case 'dashboard':
        return (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto space-y-12 py-12"
          >
            <div className="text-center space-y-4">
              <h1 className="text-6xl font-bold tracking-tight bg-gradient-to-r from-indigo-400 to-indigo-600 bg-clip-text text-transparent">
                Compiler Visualizer
              </h1>
              <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                A professional multi-phase compiler frontend designed to bridge the gap between theory and implementation.
              </p>
              <button 
                onClick={() => setCurrentPage('ide')}
                className="mt-8 px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full font-semibold transition-all flex items-center gap-2 mx-auto"
              >
                Get Started <ChevronRight size={20} />
              </button>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              <div className="p-8 bg-slate-900 rounded-3xl border border-slate-800 space-y-4">
                <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500">
                  <Users size={24} />
                </div>
                <h3 className="text-xl font-semibold">The Team</h3>
                <ul className="space-y-2 text-slate-400">
                  <li>Rachit Kumar (Lead)</li>
                  <li>Laksh Bajaj</li>
                  <li>Nimesh Kumar</li>
                  <li>Nilesh Aditya</li>
                </ul>
              </div>
              <div className="p-8 bg-slate-900 rounded-3xl border border-slate-800 space-y-4">
                <div className="w-12 h-12 bg-indigo-500/10 rounded-2xl flex items-center justify-center text-indigo-500">
                  <Github size={24} />
                </div>
                <h3 className="text-xl font-semibold">Project Scope</h3>
                <p className="text-slate-400">
                  Interactive visualization of Lexical Analysis, Recursive Descent Parsing, and Three-Address Code generation.
                </p>
              </div>
            </div>
          </motion.div>
        );

      case 'ide':
        return (
          <div className="h-full flex flex-col gap-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Main Editor</h2>
              <button 
                onClick={runAnalysis}
                className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-medium flex items-center gap-2 transition-colors"
              >
                <Play size={18} /> Analyze Code
              </button>
            </div>
            <div className="flex-1 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col">
              <div className="px-4 py-2 bg-slate-800/50 border-bottom border-slate-800 flex items-center gap-2 text-xs text-slate-400 font-mono">
                main.c
              </div>
              <textarea 
                value={sourceCode}
                onChange={(e) => setSourceCode(e.target.value)}
                className="flex-1 p-6 bg-transparent outline-none resize-none font-mono text-indigo-300 text-lg leading-relaxed"
                spellCheck={false}
              />
            </div>
          </div>
        );

      case 'lexer':
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Lexical Analyzer</h2>
              <button 
                onClick={() => setCurrentPage('parser')}
                className="px-4 py-2 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 rounded-lg text-sm flex items-center gap-2 transition-all"
              >
                Proceed to Syntax Analysis <ChevronRight size={16} />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {analysis?.tokens.map((token, i) => (
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.02 }}
                  key={i} 
                  className="p-4 bg-slate-900 rounded-xl border border-slate-800 flex flex-col gap-2"
                >
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded w-fit ${
                    token.type === 'KEYWORD' ? 'bg-indigo-500/20 text-indigo-400' :
                    token.type === 'IDENTIFIER' ? 'bg-emerald-500/20 text-emerald-400' :
                    token.type === 'NUMBER' ? 'bg-amber-500/20 text-amber-400' :
                    'bg-slate-500/20 text-slate-400'
                  }`}>
                    {token.type}
                  </span>
                  <span className="text-lg font-mono font-medium">{token.value}</span>
                  <span className="text-[10px] text-slate-500">Line {token.line}, Col {token.column}</span>
                </motion.div>
              ))}
            </div>
          </div>
        );

      case 'parser':
        return (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Syntax & Semantic Hub</h2>
              <button 
                onClick={() => setCurrentPage('icg')}
                className="px-4 py-2 bg-indigo-600/20 text-indigo-400 hover:bg-indigo-600/30 rounded-lg text-sm flex items-center gap-2 transition-all"
              >
                Proceed to Code Generation <ChevronRight size={16} />
              </button>
            </div>
            <div className="grid lg:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xl font-semibold text-slate-400">Parse Tree Visualization</h3>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-1 rounded uppercase font-bold tracking-widest">
                    Pass 2: Syntax Analysis
                  </span>
                </div>
                {analysis?.parseTree && analysis.parseTree.children?.length! > 0 ? (
                  <TreeVisualizer data={analysis.parseTree} />
                ) : (
                  <div className="w-full h-[400px] bg-slate-900 rounded-xl border border-slate-800 flex flex-col items-center justify-center text-slate-500 gap-4">
                    <Network size={48} className="opacity-20" />
                    <p>No valid syntax tree generated. Please check your code in the IDE.</p>
                  </div>
                )}
              </div>
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-slate-400">Symbol Table</h3>
                <div className="bg-slate-900 rounded-xl border border-slate-800 overflow-hidden">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-800/50 text-slate-400">
                      <tr>
                        <th className="p-3">Name</th>
                        <th className="p-3">Type</th>
                        <th className="p-3">Kind</th>
                        <th className="p-3">Size</th>
                        <th className="p-3">Scope</th>
                        <th className="p-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {analysis?.symbolTable.map((entry, i) => (
                        <tr key={i}>
                          <td className="p-3 font-mono text-indigo-400">{entry.name}</td>
                          <td className="p-3">{entry.type}</td>
                          <td className="p-3 text-xs text-slate-400">{entry.kind}</td>
                          <td className="p-3 text-xs text-slate-400">{entry.size || '-'}</td>
                          <td className="p-3 text-xs text-slate-500">{entry.scope}</td>
                          <td className="p-3">
                            <span className={`text-[10px] px-2 py-0.5 rounded ${
                              entry.value === 'Initialized' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-amber-500/10 text-amber-400'
                            }`}>
                              {entry.value}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {analysis?.errors.length! > 0 && (
                  <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl space-y-2">
                    <div className="flex items-center gap-2 text-red-500 font-semibold">
                      <AlertCircle size={16} /> Syntax Errors
                    </div>
                    <ul className="text-xs text-red-400 space-y-1">
                      {analysis?.errors.map((err, i) => <li key={i}>{err}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        );

      case 'icg':
        return (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Intermediate Code (3AC)</h2>
              <button className="px-4 py-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-sm flex items-center gap-2 transition-colors">
                <Download size={16} /> Export
              </button>
            </div>
            <div className="bg-slate-900 rounded-2xl border border-slate-800 p-8 font-mono text-lg space-y-2">
              {analysis?.threeAddressCode.map((line, i) => (
                <div key={i} className="flex gap-4">
                  <span className="text-slate-600 w-8 select-none">{i + 1}</span>
                  <span className="text-indigo-300">{line}</span>
                </div>
              ))}
              {analysis?.threeAddressCode.length === 0 && (
                <div className="text-slate-600 italic">No code generated. Run analysis first.</div>
              )}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-slate-950 text-slate-50">
      {/* Sidebar Navigation */}
      <aside className="w-64 border-r border-slate-900 flex flex-col p-6 gap-8">
        <div className="flex items-center gap-3 px-2">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <Terminal size={18} className="text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">Compiler.io</span>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setCurrentPage(item.id as Page)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${
                currentPage === item.id 
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20' 
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-200'
              }`}
            >
              <item.icon size={20} />
              <span className="font-medium">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 bg-slate-900 rounded-2xl border border-slate-800">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Status</p>
          <div className="flex items-center gap-2 text-xs">
            <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
            <span className="text-slate-300">System Ready</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-auto p-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
