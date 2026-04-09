import React, { useState } from 'react';
import { Norma } from '../types';
import { Modal } from './Modal';
import { calculateStawka } from '../utils/calculations';

interface NormyProps {
  normy: Norma[];
  onAdd: (norma: Omit<Norma, 'id'>) => void;
  onDelete: (id: string) => void;
  onEdit: (norma: Norma) => void;
}

export const Normy: React.FC<NormyProps> = ({ normy, onAdd, onDelete, onEdit }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingNorma, setEditingNorma] = useState<Norma | null>(null);
  const [formData, setFormData] = useState({
    nazwaButelki: '',
    norma: '',
    iloscOsob: '',
    stawka: '',
  });

  const handleOpenAdd = () => {
    setEditingNorma(null);
    setFormData({
      nazwaButelki: '',
      norma: '',
      iloscOsob: '',
      stawka: '',
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (norma: Norma) => {
    setEditingNorma(norma);
    setFormData({
      nazwaButelki: norma.nazwaButelki,
      norma: norma.norma.toString(),
      iloscOsob: norma.iloscOsob.toString(),
      stawka: norma.stawka.toString(),
    });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const normaVal = parseInt(formData.norma);
    const osobyVal = parseInt(formData.iloscOsob);
    
    const data = {
      nazwaButelki: formData.nazwaButelki,
      norma: normaVal,
      iloscOsob: osobyVal,
      stawka: calculateStawka(normaVal, osobyVal),
    };

    if (editingNorma) {
      onEdit({ ...data, id: editingNorma.id });
    } else {
      onAdd(data);
    }

    setIsModalOpen(false);
    setFormData({
      nazwaButelki: '',
      norma: '',
      iloscOsob: '',
      stawka: '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Nagłówek */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white">Normy</h2>
          <p className="text-slate-400">Zarządzaj normami produkcyjnymi</p>
        </div>
        <button
          onClick={handleOpenAdd}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors shadow-lg shadow-blue-600/30"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Dodaj
        </button>
      </div>

      {/* Tabela */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-slate-700/50">
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Nazwa Butelki</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Norma</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Ilość Osób</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-slate-300">Stawka (PLN)</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-slate-300">Akcje</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700">
              {normy.length > 0 ? (
                normy.map((norma) => (
                  <tr key={norma.id} className="hover:bg-slate-700/30 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                          <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                          </svg>
                        </div>
                        <span className="text-white font-medium">{norma.nazwaButelki}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-white">{norma.norma.toLocaleString()} szt.</span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/20 text-blue-400">
                        {norma.iloscOsob} {norma.iloscOsob === 1 ? 'osoba' : norma.iloscOsob < 5 ? 'osoby' : 'osób'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-emerald-400 font-semibold">{norma.stawka.toFixed(4)} PLN</span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(norma)}
                          className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700 rounded-lg transition-colors"
                          title="Edytuj"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                        <button
                          onClick={() => onDelete(norma.id)}
                          className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700 rounded-lg transition-colors"
                          title="Usuń"
                        >
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    Brak norm. Kliknij "Dodaj" aby dodać pierwszą normę.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingNorma ? 'Edytuj normę' : 'Dodaj nową normę'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Nazwa Butelki
            </label>
            <input
              type="text"
              value={formData.nazwaButelki}
              onChange={(e) => setFormData({ ...formData, nazwaButelki: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="np. Butelka 0.5L Standard"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Norma (ilość sztuk)
            </label>
            <input
              type="number"
              value={formData.norma}
              onChange={(e) => setFormData({ ...formData, norma: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="np. 1000"
              min="1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Ilość Osób
            </label>
            <input
              type="number"
              value={formData.iloscOsob}
              onChange={(e) => setFormData({ ...formData, iloscOsob: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="np. 2"
              min="1"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              Stawka (PLN za sztukę) - Obliczana automatycznie
            </label>
            <input
              type="text"
              value={calculateStawka(parseInt(formData.norma) || 0, parseInt(formData.iloscOsob) || 0).toFixed(4)}
              disabled
              className="w-full px-4 py-2 bg-slate-700/50 border border-slate-600 rounded-lg text-slate-300 cursor-not-allowed"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="flex-1 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg font-medium transition-colors"
            >
              Anuluj
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium transition-colors"
            >
              {editingNorma ? 'Zapisz' : 'Dodaj'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
