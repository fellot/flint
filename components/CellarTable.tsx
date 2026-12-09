'use client';

import { useEffect, useRef } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, BookOpen, Edit3, GlassWater, Image as ImageIcon, MoreHorizontal, Trash2, UserPlus, Wine as WineIcon } from 'lucide-react';
import type { Wine } from '@/types/wine';
import type { WineSort, WineSortKey } from '@/utils/cellar';
import { styleFamily } from '@/utils/cellar';
import BottlePortrait from './BottlePortrait';
import CriticScores from './CriticScores';

interface Props {
  wines: Wine[];
  locale: 'en' | 'pt';
  journal: boolean;
  sort: WineSort;
  onSort: (key: WineSortKey) => void;
  onView: (wine: Wine) => void;
  onEdit: (wine: Wine) => void;
  onDrink: (wine: Wine) => void;
  onDelete: (wine: Wine) => void;
  onReview: (wine: Wine) => void;
  onParticipants: (wine: Wine) => void;
  onPostcard: (wine: Wine) => void;
}

export default function CellarTable({ wines, locale, journal, sort, onSort, onView, onEdit, onDrink, onDelete, onReview, onParticipants, onPostcard }: Props) {
  const pt = locale === 'pt';
  const columns: { key: WineSortKey; label: string }[] = [
    { key: 'name', label: pt ? 'Vinho' : 'Wine' },
    ...(journal ? [{ key: 'myRating' as const, label: pt ? 'Minha nota' : 'My score' }] : []),
    { key: 'country', label: pt ? 'País / região' : 'Country / region' },
    { key: 'style', label: pt ? 'Estilo' : 'Style' },
    { key: 'vintage', label: pt ? 'Safra' : 'Vintage' },
    { key: journal ? 'consumed' : 'window', label: journal ? (pt ? 'Consumido em' : 'Enjoyed on') : (pt ? 'Consumo' : 'Drink window') },
    { key: journal ? 'status' : 'peak', label: journal ? 'Status' : (pt ? 'Apogeu' : 'Peak') },
    { key: 'quantity', label: pt ? 'Qtd.' : 'Qty' },
    ...(!journal ? [{ key: 'criticRating' as const, label: pt ? 'Críticos' : 'Critic scores' }] : []),
    ...(journal ? [
      { key: 'myComment' as const, label: pt ? 'Meu comentário' : 'My comment' },
      { key: 'participants' as const, label: pt ? 'Compartilhado com' : 'Shared with' },
    ] : [{ key: 'location' as const, label: pt ? 'Localização' : 'Location' }]),
  ];
  const statuses = { consumed: pt ? 'Consumido' : 'Consumed', gifted: pt ? 'Presenteado' : 'Gifted', sold: pt ? 'Vendido' : 'Sold', in_cellar: pt ? 'Na adega' : 'In cellar' };
  return <>
    <p className="table-sort-hint">{pt ? 'Clique no título de uma coluna para ordenar. Clique novamente para inverter.' : 'Click a column heading to sort. Click again to reverse.'}</p>
    <div className="compact-table-frame">
      <table className="compact-wine-table">
        <caption className="sr-only">{pt ? 'Sua coleção de vinhos. Ordene usando os botões nos títulos das colunas.' : 'Your wine collection. Sort with the buttons in each column heading.'}</caption>
        <thead><tr>{columns.map(column => <th key={column.key} scope="col" aria-sort={sort.key === column.key ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}>
          <button onClick={() => onSort(column.key)}>{column.label}{sort.key === column.key ? (sort.direction === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />) : <ArrowUpDown size={11} />}</button>
        </th>)}<th scope="col"><span className="sr-only">{pt ? 'Ações' : 'Actions'}</span></th></tr></thead>
        <tbody>{wines.map(wine => <tr key={wine.id}>
          <td className="table-wine-name"><button onClick={() => onView(wine)} aria-label={`${pt ? 'Ver' : 'View'} ${wine.bottle}`}><BottlePortrait wine={wine} /><span><strong>{wine.bottle}</strong>{wine.coravin && <small>Coravin</small>}</span></button></td>
          {journal && <td className="table-number table-score"><button className="personal-score" onClick={() => onReview(wine)} aria-label={`${pt ? 'Avaliar' : 'Review'} ${wine.bottle}`}>{wine.myRating == null ? (pt ? 'Avaliar' : 'Rate') : <>{wine.myRating}<small>/100</small></>}<Edit3 size={11} /></button></td>}
          <td className="table-origin"><span>{wine.country}</span><small title={wine.region}>{wine.region || '—'}</small></td>
          <td className="table-style"><span className="table-wine-style"><i className={`style-dot dot-${styleFamily(wine.style)}`} />{wine.style || '—'}</span></td>
          <td className="table-number table-vintage">{wine.vintage || 'NV'}</td>
          <td className="table-window">{journal ? (wine.consumedDate ? new Intl.DateTimeFormat(pt ? 'pt-BR' : 'en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(new Date(wine.consumedDate)) : '—') : wine.drinkingWindow || '—'}</td>
          <td className="table-peak">{journal ? statuses[wine.status] : wine.peakYear || '—'}</td>
          <td className="table-number table-qty" data-unit={wine.quantity === 1 ? (pt ? 'garrafa' : 'bottle') : (pt ? 'garrafas' : 'bottles')}>{wine.quantity}</td>
          {!journal && <td className="table-number table-critic"><CriticScores wine={wine} locale={locale} /></td>}
          {journal ? <><td className="table-comment"><button onClick={() => onReview(wine)} title={wine.myComment || ''}>{wine.myComment || (pt ? 'Adicionar comentário' : 'Add a comment')}</button></td><td className="table-participants" title={wine.participants?.map(person => person.name).join(', ')}>{wine.participants?.map(person => person.name).join(', ') || '—'}</td></> : <td className="table-location">{wine.location || '—'}</td>}
          <td className="table-actions"><RowActions wine={wine} pt={pt} journal={journal} onView={onView} onEdit={onEdit} onDrink={onDrink} onDelete={onDelete} onParticipants={onParticipants} onPostcard={onPostcard} /></td>
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}

type RowActionProps = Pick<Props, 'onView' | 'onEdit' | 'onDrink' | 'onDelete' | 'onParticipants' | 'onPostcard'> & { wine: Wine; pt: boolean; journal: boolean };

// One labelled primary action per row; everything else, including delete, lives in the ⋯ menu.
function RowActions({ wine, pt, journal, onView, onEdit, onDrink, onDelete, onParticipants, onPostcard }: RowActionProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const close = (event: Event) => {
      const element = menu.current;
      if (!element?.open) return;
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !element.contains(event.target as Node)) {
        element.open = false;
        if (event instanceof KeyboardEvent) element.querySelector('summary')?.focus();
      }
    };
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close); document.removeEventListener('keydown', close); };
  }, []);
  const run = (action: (wine: Wine) => void) => () => { if (menu.current) menu.current.open = false; action(wine); };
  const inCellar = wine.status === 'in_cellar';
  return <div className="table-row-actions">
    <button className="table-primary-action" onClick={() => inCellar ? onDrink(wine) : onView(wine)} disabled={inCellar && wine.quantity < 1} aria-label={`${inCellar ? (pt ? 'Abrir uma garrafa de' : 'Open a bottle of') : (pt ? 'Ver' : 'Revisit')} ${wine.bottle}`}>
      {inCellar ? <GlassWater size={14} /> : <BookOpen size={14} />}<span>{inCellar ? (pt ? 'Abrir' : 'Open') : (pt ? 'Ver' : 'Revisit')}</span>
    </button>
    <details ref={menu} className="wine-more table-more"><summary aria-label={`${pt ? 'Mais opções para' : 'More actions for'} ${wine.bottle}`}><MoreHorizontal size={17} /></summary><div className="wine-more-menu">
      {inCellar && <button onClick={run(onView)}><WineIcon size={14} />{pt ? 'Ver detalhes' : 'View details'}</button>}
      {journal && wine.status === 'consumed' && wine.inMyJournal && <button onClick={run(onPostcard)}><ImageIcon size={14} />{pt ? 'Criar cartão de degustação' : 'Create tasting postcard'}</button>}
      {journal && <button onClick={run(onParticipants)}><UserPlus size={14} />{pt ? 'Adicionar participantes' : 'Add participants'}</button>}
      <button onClick={run(onEdit)}><Edit3 size={14} />{pt ? 'Editar vinho' : 'Edit wine'}</button>
      <button className="delete-action" onClick={run(onDelete)}><Trash2 size={14} />{pt ? 'Excluir vinho' : 'Delete wine'}</button>
    </div></details>
  </div>;
}
