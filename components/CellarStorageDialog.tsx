'use client';

import { useRef, useState } from 'react';
import { Edit3, Plus, Refrigerator, Trash2 } from 'lucide-react';
import type { CellarFridge, CellarStorage, FridgeInput } from '@/types/database';
import type { Wine } from '@/types/wine';
import CellarDialog from './CellarDialog';
import FridgeShelves from './FridgeShelves';
import { moveOnShelf, type ShelfLevel } from '@/lib/shelf-order';

export default function CellarStorageDialog({ storage, wines, locale, onSave, onDelete, onArrange, onClose }: {
  storage: CellarStorage; wines: Wine[]; locale: 'en' | 'pt'; onSave: (input: FridgeInput) => Promise<void>; onDelete: (id: string) => Promise<void>; onArrange?: (levels: ShelfLevel[]) => Promise<void>; onClose: () => void;
}) {
  const pt = locale === 'pt';
  const [editing, setEditing] = useState<FridgeInput | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const newFridge = () => { setEditing({ name: '', levelCount: 6, firstLevel: 1 }); setRemoving(null); setError(''); setNotice(''); };
  const edit = (fridge: CellarFridge) => { setEditing({ id: fridge.id, name: fridge.name, levelCount: fridge.level_count, firstLevel: fridge.first_level }); setRemoving(null); setError(''); setNotice(''); };
  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing || pending) return;
    setPending(true); setError('');
    try { await onSave(editing); setEditing(null); setNotice(pt ? 'Adega salva. Os locais dos vinhos foram atualizados.' : 'Wine fridge saved. Bottle locations are up to date.'); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to save wine fridge.'); }
    finally { setPending(false); }
  }
  async function remove(id: string) {
    if (pending) return;
    setPending(true); setError('');
    try { await onDelete(id); setRemoving(null); setNotice(pt ? 'Adega removida.' : 'Wine fridge removed.'); }
    catch (error) { setError(error instanceof Error ? error.message : 'Unable to remove wine fridge.'); }
    finally { setPending(false); }
  }
  // Saves run one at a time; a move made while one is saving waits for it.
  const queue = useRef(Promise.resolve());
  function move(wineId: string, toLabel: string, index: number) {
    if (!onArrange) return;
    const levels = moveOnShelf(wines, wineId, toLabel, index);
    if (!levels.length) return;
    setError('');
    setNotice(pt ? 'Salvando a ordem…' : 'Saving the order…');
    queue.current = queue.current.then(() => onArrange(levels))
      .then(() => setNotice(pt ? 'Ordem salva.' : 'Order saved.'))
      .catch(error => { setNotice(''); setError(error instanceof Error ? error.message : 'Unable to save the order.'); });
  }
  return <CellarDialog title={pt ? 'Gerenciar adegas' : 'Manage wine fridges'} pending={pending} onClose={onClose}>
    <p className="eyebrow">{pt ? 'CADA GARRAFA EM SEU LUGAR' : 'A PLACE FOR EVERY BOTTLE'}</p>
    <h2>{pt ? 'Suas adegas.' : 'Your wine fridges.'}</h2>
    <p className="dialog-description">{pt ? 'Dê um nome à adega e escolha seus níveis. Passe o mouse ou toque numa garrafa para ver o vinho; arraste para reordenar ou mudar de nível.' : 'Name your fridge and set its levels. Hover or tap a bottle to see the wine; drag it to reorder or move it to another level.'}</p>
    {error && <p className="flint-alert" role="alert">{error}</p>}
    {notice && <p className="people-success" role="status">{notice}</p>}
    {editing ? <form className="drink-form fridge-editor" onSubmit={save}><fieldset disabled={pending}>
      <label>{pt ? 'Nome da adega' : 'Fridge name'}<input autoFocus required maxLength={80} value={editing.name} placeholder="Wine Fridge A" onChange={event => setEditing({ ...editing, name: event.target.value })} /></label>
      <div className="tasting-basics"><label>{pt ? 'Número de níveis' : 'Number of levels'}<input type="number" required min={1} max={50} value={editing.levelCount || ''} onChange={event => setEditing({ ...editing, levelCount: Number(event.target.value) })} /></label><label>{pt ? 'Primeiro nível' : 'First level'}<select value={editing.firstLevel} onChange={event => setEditing({ ...editing, firstLevel: Number(event.target.value) })}><option value={1}>L1</option><option value={0}>L0</option></select></label></div>
      <p className="sharing-note">{pt ? 'Níveis' : 'Levels'}: L{editing.firstLevel}–L{editing.firstLevel + Math.max(1, editing.levelCount) - 1}. {pt ? 'Renomear atualiza os locais dos vinhos. Mova os vinhos antes de remover níveis ocupados.' : 'Renaming updates bottle locations. Move wines before removing occupied levels.'}</p>
      <div className="detail-actions"><button type="submit" className="flint-button">{pending ? (pt ? 'Salvando…' : 'Saving…') : (pt ? 'Salvar adega' : 'Save wine fridge')}</button><button type="button" className="text-button" onClick={() => { setEditing(null); setError(''); }}>{pt ? 'Cancelar' : 'Cancel'}</button></div>
    </fieldset></form> : <>
      <div className="fridge-list">{storage.fridges.map(fridge => {
        const levels = storage.locations.filter(location => location.fridge_id === fridge.id).sort((a, b) => a.level! - b.level!);
        const occupied = wines.some(wine => levels.some(level => level.label === wine.location));
        return <section className="fridge-card" key={fridge.id}>
          <header><Refrigerator size={24} strokeWidth={1.4} /><div><h3>{fridge.name}</h3><p>{fridge.level_count} {pt ? 'níveis' : 'levels'} · L{fridge.first_level}–L{fridge.first_level + fridge.level_count - 1}</p></div><button type="button" className="icon-button" disabled={pending} aria-label={`${pt ? 'Editar' : 'Edit'} ${fridge.name}`} onClick={() => edit(fridge)}><Edit3 size={16} /></button></header>
          <FridgeShelves levels={levels} wines={wines} pt={pt} disabled={pending || !onArrange} onMove={move} />
          <footer>{removing === fridge.id ? <><span>{pt ? 'Remover esta adega vazia?' : 'Remove this empty fridge?'}</span><button type="button" disabled={pending} onClick={() => remove(fridge.id)}>{pt ? 'Remover' : 'Remove'}</button><button type="button" disabled={pending} onClick={() => setRemoving(null)}>{pt ? 'Cancelar' : 'Cancel'}</button></> : <button type="button" disabled={pending || occupied} onClick={() => { setRemoving(fridge.id); setNotice(''); }} title={occupied ? (pt ? 'Mova todos os vinhos antes de remover a adega.' : 'Move all wines before removing this fridge.') : undefined}><Trash2 size={12} />{pt ? 'Remover adega vazia' : 'Remove empty fridge'}</button>}</footer>
        </section>;
      })}</div>
      {!storage.fridges.length && <p className="sharing-note">{pt ? 'Comece com sua primeira adega.' : 'Start with your first wine fridge.'}</p>}
      <button type="button" className="flint-button" disabled={pending} onClick={newFridge}><Plus size={15} />{pt ? 'Adicionar adega' : 'Add wine fridge'}</button>
      {storage.locations.some(location => !location.fridge_id && location.label) && <p className="sharing-note storage-legacy-note">{pt ? 'Outros locais existentes foram preservados. Para reorganizar essas garrafas, edite o vinho e escolha um nível.' : 'Other existing locations have been preserved. To reorganize those bottles, edit a wine and choose a level.'}</p>}
    </>}
  </CellarDialog>;
}
