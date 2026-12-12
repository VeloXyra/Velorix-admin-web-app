import React, { useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, Printer, X } from 'lucide-react';
import { useVelorixStore } from '../store/useVelorixStore';
import type { TransactionStatus, WalletTransaction } from '../types';
import { checkUtrReplay, formatInr } from '../utils/velorixLogic';
import { GeistAvatar } from './GeistAvatar';

const TX_FILTERS: Array<'ALL' | TransactionStatus> = [
  'ALL',
  'PENDING',
  'COMPLETED',
  'REJECTED',
];

function formatLedgerTime(ts: number): string {
  return new Date(ts).toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export const WalletManagementView: React.FC = () => {
  const { transactions, players, decideTransaction } = useVelorixStore();
  const [filter, setFilter] = useState<'ALL' | TransactionStatus>('ALL');
  const [search, setSearch] = useState('');
  const [receiptTx, setReceiptTx] = useState<WalletTransaction | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const playerById = useMemo(() => {
    const map = new Map<string, (typeof players)[number]>();
    for (const p of players) map.set(p.uid, p);
    return map;
  }, [players]);

  const pendingUtrCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const tx of transactions) {
      if (tx.status === 'PENDING' && tx.utrNumber) {
        const key = tx.utrNumber.trim();
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    return counts;
  }, [transactions]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (filter !== 'ALL' && tx.status !== filter) return false;
      if (!q) return true;
      const p = playerById.get(tx.userId);
      return (
        tx.id.toLowerCase().includes(q) ||
        tx.detail.toLowerCase().includes(q) ||
        (tx.utrNumber ?? '').toLowerCase().includes(q) ||
        (p?.inGameName ?? '').toLowerCase().includes(q)
      );
    });
  }, [transactions, filter, search, playerById]);

  const pendingDepositItems = transactions.filter(
    (tx) => tx.status === 'PENDING' && tx.type === 'DEPOSIT'
  );
  const pendingWithdrawalItems = transactions.filter(
    (tx) => tx.status === 'PENDING' && tx.type === 'WITHDRAWAL'
  );
  const pendingDeposits = pendingDepositItems.reduce((acc, tx) => acc + tx.amount, 0);
  const pendingWithdrawals = pendingWithdrawalItems.reduce((acc, tx) => acc + tx.amount, 0);
  const totalEscrowBalances = players.reduce((acc, p) => acc + p.walletBalance, 0);

  const handleCopyText = (key: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Escrow Summary */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl geist-card p-4">
          <div className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
            Total Player Escrow Balances
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
            {formatInr(totalEscrowBalances)}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1]">
            {players.length} player accounts
          </div>
        </div>

        <div className="rounded-xl geist-card p-4">
          <div className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
            Pending UPI Deposits
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">
            {formatInr(pendingDeposits)}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1]">
            {pendingDepositItems.length} deposit requests
          </div>
        </div>

        <div className="rounded-xl geist-card p-4">
          <div className="text-xs font-medium text-[#666666] dark:text-[#A1A1A1]">
            Pending Withdrawals
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#171717] dark:text-[#EDEDED]">
            {formatInr(pendingWithdrawals)}
          </div>
          <div className="mt-1 text-xs text-[#666666] dark:text-[#A1A1A1]">
            {pendingWithdrawalItems.length} withdrawal requests
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl geist-surface-2 border border-[#EBEBEB] dark:border-[#2E2E2E]">
          {TX_FILTERS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                filter === st
                  ? 'bg-[#171717] text-white dark:bg-[#EDEDED] dark:text-[#0A0A0A] font-semibold'
                  : 'text-[#666666] dark:text-[#A1A1A1] hover:text-[#171717] dark:hover:text-[#EDEDED]'
              }`}
            >
              {st === 'ALL' ? 'All Ledger' : st}
            </button>
          ))}
        </div>

        <input
          type="search"
          aria-label="Search transactions by ID, IGN, or UTR"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search UTR, player IGN, or tx ID..."
          className="w-full sm:w-72 rounded-lg geist-input px-3 py-2 text-sm placeholder:text-[#8F8F8F] dark:placeholder:text-[#666666]"
        />
      </div>

      {/* Ledger Table */}
      <div className="rounded-xl geist-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EBEBEB] dark:border-[#2E2E2E] text-xs text-[#666666] dark:text-[#A1A1A1] geist-surface-2">
                <th className="py-3 px-4 font-medium">Tx ID / Type</th>
                <th className="py-3 px-4 font-medium">Player</th>
                <th className="py-3 px-4 font-medium">Detail & UTR</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EBEBEB] dark:divide-[#242424] text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-sm text-[#666666] dark:text-[#A1A1A1]">
                    No ledger entries match your current filter or search query.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const player = playerById.get(tx.userId);
                  const replay =
                    tx.status === 'PENDING' && tx.utrNumber
                      ? checkUtrReplay(tx.utrNumber, tx.id, transactions)
                      : { isReplay: false };
                  const isPendingDuplicate =
                    !replay.isReplay &&
                    tx.status === 'PENDING' &&
                    !!tx.utrNumber &&
                    (pendingUtrCounts.get(tx.utrNumber.trim()) ?? 0) > 1;
                  const displayIgn = player?.inGameName ?? tx.userId;
                  return (
                    <tr key={tx.id} className="hover:bg-[#FAFAFA] dark:hover:bg-[#1A1A1A]">
                      <td className="py-3 px-4">
                        <div className="font-mono text-xs font-semibold text-[#171717] dark:text-[#EDEDED]">
                          {tx.id}
                        </div>
                        <div className="text-xs text-[#666666] dark:text-[#A1A1A1] font-mono tabular-nums">
                          {tx.type} · {formatLedgerTime(tx.timestamp)}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <GeistAvatar name={displayIgn} size={28} />
                          <div>
                            <div className="font-medium text-[#171717] dark:text-[#EDEDED]">
                              {displayIgn}
                            </div>
                            <div className="text-xs font-mono tabular-nums text-[#666666] dark:text-[#A1A1A1]">
                              Bal: {formatInr(player?.walletBalance ?? 0)}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <div className="text-xs text-[#171717] dark:text-[#EDEDED] truncate">
                          {tx.detail}
                        </div>
                        {tx.utrNumber && (
                          <div className="flex items-center gap-2 text-xs font-mono text-[#666666] dark:text-[#A1A1A1] mt-0.5">
                            <span>UTR: {tx.utrNumber}</span>
                            <button
                              type="button"
                              onClick={() => handleCopyText(`utr_${tx.id}`, tx.utrNumber!)}
                              aria-label={`Copy UTR ${tx.utrNumber}`}
                              className="inline-flex items-center gap-1 text-[11px] text-[#666666] hover:text-[#171717] dark:text-[#A1A1A1] dark:hover:text-[#EDEDED] transition-colors"
                            >
                              <Copy className="w-3 h-3" aria-hidden="true" />
                              {copiedId === `utr_${tx.id}` ? 'Copied' : 'Copy'}
                            </button>
                          </div>
                        )}
                        {replay.isReplay && (
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-red-600 dark:text-red-400 mt-0.5">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            UTR Replay Alert ({replay.conflictingTxId})
                          </div>
                        )}
                        {isPendingDuplicate && (
                          <div className="inline-flex items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                            <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                            Duplicate Pending UTR — verify before approving both
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#171717] dark:text-[#EDEDED]">
                        {formatInr(tx.amount)}
                      </td>

                      <td className="py-3 px-4">
                        <span
                          className={`text-xs font-mono font-semibold ${
                            tx.status === 'COMPLETED'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : tx.status === 'PENDING'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          {tx.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-2">
                          {tx.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => decideTransaction(tx.id, 'APPROVE')}
                                aria-label={`Approve ${tx.id}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() => decideTransaction(tx.id, 'REJECT')}
                                aria-label={`Reject ${tx.id}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
                              >
                                <X className="w-3.5 h-3.5" aria-hidden="true" />
                                Reject
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setReceiptTx(tx)}
                            aria-label={`View receipt for ${tx.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg geist-btn-secondary text-xs font-medium whitespace-nowrap shrink-0"
                          >
                            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                            Receipt
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Android Tactile Receipt Printer Dialog */}
      {receiptTx && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-xl geist-card geist-shadow-modal p-6">
            <div className="flex items-center justify-between pb-3 border-b border-dashed border-[#C9C9C9] dark:border-[#2E2E2E]">
              <div>
                <h3 id="receipt-dialog-title" className="text-sm font-bold text-[#171717] dark:text-[#EDEDED]">
                  TRANSACTION RECEIPT
                </h3>
                <p className="text-[11px] font-mono text-[#666666] dark:text-[#A1A1A1]">
                  {receiptTx.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                aria-label="Close receipt dialog"
                className="p-1.5 rounded-lg text-[#666666] hover:text-[#171717] dark:text-[#A1A1A1] dark:hover:text-[#EDEDED]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <dl className="mt-4 space-y-2.5 text-xs font-mono">
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">id</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED] font-semibold">{receiptTx.id}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">userId</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED]">{receiptTx.userId}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">amount</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED] font-bold tabular-nums">
                  {formatInr(receiptTx.amount)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">type</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED]">{receiptTx.type}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">status</dt>
                <dd
                  className={`font-semibold ${
                    receiptTx.status === 'COMPLETED'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : receiptTx.status === 'PENDING'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-red-600 dark:text-red-400'
                  }`}
                >
                  {receiptTx.status}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-[#666666] dark:text-[#A1A1A1]">timestamp</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED] tabular-nums">
                  {receiptTx.timestamp}
                </dd>
              </div>
              <div className="pt-2 border-t border-dashed border-[#C9C9C9] dark:border-[#2E2E2E]">
                <dt className="text-[#666666] dark:text-[#A1A1A1] mb-1">detail</dt>
                <dd className="text-[#171717] dark:text-[#EDEDED] break-words leading-relaxed">
                  {receiptTx.detail}
                </dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleCopyText(`receipt_${receiptTx.id}`, JSON.stringify(receiptTx, null, 2))}
                className="inline-flex items-center justify-center gap-1.5 py-2 rounded-lg geist-btn-secondary text-xs font-medium"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copiedId === `receipt_${receiptTx.id}` ? 'Copied JSON' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="py-2 rounded-lg geist-btn-primary text-xs font-semibold"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
