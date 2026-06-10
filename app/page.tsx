'use client';

import { useState, useEffect, useCallback } from 'react';
import { Sparkles, Copy, Trash2, Pencil, Check, X, CheckSquare, Square, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';

interface TextItem {
  id: string;
  content: string;
  theme: string;
  createdAt: string;
}

export default function Home() {
  const [theme, setTheme] = useState('');
  const [count, setCount] = useState(50);
  const [generating, setGenerating] = useState(false);
  const [texts, setTexts] = useState<TextItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editContent, setEditContent] = useState('');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadTexts = useCallback(async () => {
    try {
      const res = await fetch('/api/texts');
      const data = await res.json();
      setTexts(data.texts || []);
    } catch {
      toast.error('Erreur de chargement');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadTexts(); }, [loadTexts]);

  const handleGenerate = async () => {
    if (!theme.trim()) { toast.error('Entre un thème d\'abord'); return; }
    setGenerating(true);
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ theme, count }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`${data.count} textes générés et sauvegardés !`);
      await loadTexts();
    } catch (err) {
      toast.error(String(err));
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
    toast.success('Copié !');
  };

  const handleDeleteOne = async (id: string) => {
    try {
      await fetch(`/api/texts/${id}`, { method: 'DELETE' });
      setTexts(prev => prev.filter(t => t.id !== id));
      setSelected(prev => { const s = new Set(prev); s.delete(id); return s; });
      toast.success('Supprimé');
    } catch {
      toast.error('Erreur suppression');
    }
  };

  const handleDeleteSelected = async () => {
    if (selected.size === 0) return;
    try {
      await fetch('/api/texts', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      setTexts(prev => prev.filter(t => !selected.has(t.id)));
      setSelected(new Set());
      toast.success(`${selected.size} texte(s) supprimé(s)`);
    } catch {
      toast.error('Erreur suppression');
    }
  };

  const handleEdit = (t: TextItem) => {
    setEditingId(t.id);
    setEditContent(t.content);
    setExpandedId(t.id);
  };

  const handleSaveEdit = async (id: string) => {
    setSavingId(id);
    try {
      const res = await fetch(`/api/texts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: editContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTexts(prev => prev.map(t => t.id === id ? { ...t, content: editContent } : t));
      setEditingId(null);
      toast.success('Modifié !');
    } catch {
      toast.error('Erreur modification');
    } finally {
      setSavingId(null);
    }
  };

  const toggleSelect = (id: string) => {
    setSelected(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const toggleSelectAll = () => {
    setSelected(prev => prev.size === texts.length ? new Set() : new Set(texts.map(t => t.id)));
  };

  // Group texts by theme
  const grouped = texts.reduce<Record<string, TextItem[]>>((acc, t) => {
    const key = t.theme || 'Sans thème';
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-green-600 flex items-center justify-center flex-shrink-0">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold text-gray-900 leading-tight">Agro-pastorale Tech</h1>
            <p className="text-xs text-gray-400">Générateur de textes Facebook</p>
          </div>
          <span className="ml-auto text-sm text-gray-500 font-medium">{texts.length} textes</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* Generate card */}
        <div className="bg-white rounded-2xl border border-gray-200 p-5 shadow-sm">
          <h2 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-green-600" />
            Générer des textes
          </h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Thème / Sujet <span className="text-red-500">*</span>
              </label>
              <textarea
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm resize-none focus:border-green-500 focus:ring-2 focus:ring-green-100 outline-none"
                rows={2}
                placeholder="Ex: promotion des poussins de 30 jours, formation en aviculture, litière disponible..."
                value={theme}
                onChange={e => setTheme(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nombre de textes : <span className="text-green-600 font-bold">{count}</span>
              </label>
              <input
                type="range" min={10} max={100} step={5}
                value={count}
                onChange={e => setCount(Number(e.target.value))}
                className="w-full accent-green-600"
              />
              <div className="flex justify-between text-xs text-gray-400 mt-1">
                <span>10</span><span>50</span><span>100</span>
              </div>
            </div>

            <button
              onClick={handleGenerate}
              disabled={generating}
              className="w-full flex items-center justify-center gap-2 bg-green-600 hover:bg-green-700 disabled:bg-green-300 text-white font-semibold py-3 rounded-xl transition-colors text-sm"
            >
              {generating
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Génération en cours... (peut prendre 1-2 min)</>
                : <><Sparkles className="h-4 w-4" /> Générer {count} textes avec IA</>
              }
            </button>
          </div>
        </div>

        {/* Texts list */}
        {!loading && texts.length > 0 && (
          <div className="space-y-3">
            {/* Bulk actions bar */}
            <div className="flex items-center gap-3 flex-wrap">
              <button
                onClick={toggleSelectAll}
                className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 transition-colors"
              >
                {selected.size === texts.length
                  ? <CheckSquare className="h-4 w-4 text-green-600" />
                  : <Square className="h-4 w-4" />
                }
                {selected.size === texts.length ? 'Tout désélectionner' : 'Tout sélectionner'}
              </button>

              {selected.size > 0 && (
                <button
                  onClick={handleDeleteSelected}
                  className="flex items-center gap-1.5 text-sm text-red-600 hover:text-red-700 font-medium ml-auto"
                >
                  <Trash2 className="h-4 w-4" />
                  Supprimer {selected.size} sélectionné(s)
                </button>
              )}
            </div>

            {/* Grouped by theme */}
            {Object.entries(grouped).map(([groupTheme, groupTexts]) => (
              <div key={groupTheme} className="space-y-2">
                <div className="flex items-center gap-2 px-1">
                  <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{groupTheme}</span>
                  <span className="text-xs text-gray-400">({groupTexts.length})</span>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>

                {groupTexts.map(text => (
                  <TextCard
                    key={text.id}
                    text={text}
                    isSelected={selected.has(text.id)}
                    isEditing={editingId === text.id}
                    isExpanded={expandedId === text.id}
                    editContent={editContent}
                    saving={savingId === text.id}
                    onToggleSelect={() => toggleSelect(text.id)}
                    onToggleExpand={() => setExpandedId(expandedId === text.id ? null : text.id)}
                    onCopy={() => handleCopy(text.content)}
                    onEdit={() => handleEdit(text)}
                    onDelete={() => handleDeleteOne(text.id)}
                    onEditChange={setEditContent}
                    onSave={() => handleSaveEdit(text.id)}
                    onCancelEdit={() => setEditingId(null)}
                  />
                ))}
              </div>
            ))}
          </div>
        )}

        {loading && (
          <div className="flex justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-green-500" />
          </div>
        )}

        {!loading && texts.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <Sparkles className="h-12 w-12 mx-auto mb-3 text-gray-300" />
            <p className="font-medium">Aucun texte généré</p>
            <p className="text-sm mt-1">Entre un thème et clique sur Générer</p>
          </div>
        )}
      </main>
    </div>
  );
}

interface TextCardProps {
  text: TextItem;
  isSelected: boolean;
  isEditing: boolean;
  isExpanded: boolean;
  editContent: string;
  saving: boolean;
  onToggleSelect: () => void;
  onToggleExpand: () => void;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onEditChange: (v: string) => void;
  onSave: () => void;
  onCancelEdit: () => void;
}

function TextCard({ text, isSelected, isEditing, isExpanded, editContent, saving,
  onToggleSelect, onToggleExpand, onCopy, onEdit, onDelete, onEditChange, onSave, onCancelEdit
}: TextCardProps) {
  const preview = text.content.slice(0, 120);
  const needsTruncate = text.content.length > 120;

  return (
    <div className={`bg-white rounded-2xl border transition-all ${isSelected ? 'border-green-400 bg-green-50/30' : 'border-gray-200'}`}>
      <div className="p-4">
        {/* Top row: checkbox + preview + expand */}
        <div className="flex items-start gap-3">
          <button onClick={onToggleSelect} className="flex-shrink-0 mt-0.5">
            {isSelected
              ? <CheckSquare className="h-5 w-5 text-green-600" />
              : <Square className="h-5 w-5 text-gray-300" />
            }
          </button>

          <div className="flex-1 min-w-0">
            {isEditing ? (
              <textarea
                className="w-full rounded-xl border border-green-400 px-3 py-2 text-sm resize-none focus:ring-2 focus:ring-green-100 outline-none"
                rows={8}
                value={editContent}
                onChange={e => onEditChange(e.target.value)}
                autoFocus
              />
            ) : (
              <p className="text-sm text-gray-800 whitespace-pre-wrap leading-relaxed">
                {isExpanded || !needsTruncate ? text.content : preview + (needsTruncate ? '…' : '')}
              </p>
            )}

            {needsTruncate && !isEditing && (
              <button
                onClick={onToggleExpand}
                className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 mt-1.5 font-medium"
              >
                {isExpanded ? <><ChevronUp className="h-3 w-3" /> Réduire</> : <><ChevronDown className="h-3 w-3" /> Voir tout</>}
              </button>
            )}
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-100">
          {isEditing ? (
            <>
              <button
                onClick={onSave}
                disabled={saving}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white text-xs font-medium rounded-lg transition-colors disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-3 w-3 animate-spin" /> : <Check className="h-3 w-3" />}
                Sauvegarder
              </button>
              <button
                onClick={onCancelEdit}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors"
              >
                <X className="h-3 w-3" /> Annuler
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg transition-colors"
              >
                <Copy className="h-3 w-3" /> Copier
              </button>
              <button
                onClick={onEdit}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-medium rounded-lg transition-colors"
              >
                <Pencil className="h-3 w-3" /> Modifier
              </button>
              <button
                onClick={onDelete}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 text-xs font-medium rounded-lg transition-colors ml-auto"
              >
                <Trash2 className="h-3 w-3" /> Supprimer
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
