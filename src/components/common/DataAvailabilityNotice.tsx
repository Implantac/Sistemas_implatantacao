import React from 'react';
import { useData } from '../../contexts/DataContext';

/** A warning, not a permission check or proof that other data is complete. */
export const DataAvailabilityNotice: React.FC = () => {
  const { unavailableData, loading, error, refreshData } = useData();
  if (!unavailableData.length && !error) {
    return loading ? <div role="status" className="mb-4 rounded-lg border border-blue-300 bg-blue-50 p-4 text-blue-950">Carregando dados; as listas podem estar incompletas.</div> : null;
  }
  return <div role="alert" className="mb-4 rounded-lg border border-amber-400 bg-amber-50 p-4 text-amber-950">
    <p className="font-semibold">Alguns dados podem estar indisponíveis</p>
    {unavailableData.length > 0 && <p>Falha ao carregar: {unavailableData.join(', ')}. Listas vazias nessas áreas não confirmam ausência de registros.</p>}
    {error && <p>{error}</p>}
    <button type="button" disabled={loading} onClick={() => void refreshData()} className="mt-2 rounded border border-amber-700 px-3 py-1 disabled:opacity-50">
      {loading ? 'Recarregando…' : 'Tentar carregar novamente'}
    </button>
  </div>;
};
