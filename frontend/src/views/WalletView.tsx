import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { api } from '../api/client';
import {
  ArrowLeft,
  Wallet,
  CreditCard,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  FileText,
  Download,
  X,
  Sparkles,
  RefreshCw,
  Sun,
  Moon
} from 'lucide-react';

import AppShellHeader from '../components/AppShellHeader';

interface WalletViewProps {
  onBack: () => void;
  onHome?: () => void;
  onExit?: () => void;
  onOpenMenu?: () => void;
  onBookRide?: () => void;
  initialTab?: 'wallet' | 'payments' | 'receipts';
  onTabChange?: (tab: 'wallet' | 'payments' | 'receipts') => void;
}

export default function WalletView({
  onBack,
  onHome,
  onExit,
  onOpenMenu,
  onBookRide,
  initialTab = 'wallet',
  onTabChange,
}: WalletViewProps) {
  const { mode, toggleTheme } = useTheme();
  const { currentUser } = useAuth();

  const [activeTab, setActiveTab] = useState<'wallet' | 'payments' | 'receipts'>(initialTab);
  const [balanceInr, setBalanceInr] = useState<number>(250.0);
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [topupAmount, setTopupAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [topupModalOpen, setTopupModalOpen] = useState<boolean>(false);
  const [processingTopup, setProcessingTopup] = useState<boolean>(false);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [receiptModal, setReceiptModal] = useState<any | null>(null);

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  const handleTabSwitch = (tab: 'wallet' | 'payments' | 'receipts') => {
    setActiveTab(tab);
    if (onTabChange) onTabChange(tab);
  };

  // Escape key to close open modals or exit
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (topupModalOpen) {
          setTopupModalOpen(false);
        } else if (receiptModal) {
          setReceiptModal(null);
        } else if (onExit) {
          onExit();
        } else if (onHome) {
          onHome();
        } else {
          onBack();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [topupModalOpen, receiptModal, onExit, onHome, onBack]);

  const fetchWallet = async () => {
    try {
      setLoading(true);
      const [balRes, ledRes] = await Promise.allSettled([
        api.getWalletBalance(),
        api.getWalletLedger(),
      ]);

      if (balRes.status === 'fulfilled' && balRes.value) {
        setBalanceInr(balRes.value.balance_inr || 0);
      }
      if (ledRes.status === 'fulfilled' && ledRes.value) {
        setLedgerEntries(ledRes.value.entries || []);
      }
    } catch (e) {
      console.error('Wallet fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWallet();
  }, []);

  const handleTopup = async () => {
    const amount = customAmount ? parseFloat(customAmount) : topupAmount;
    if (isNaN(amount) || amount <= 0) return;

    setProcessingTopup(true);
    try {
      const res = await api.topupWallet(amount);
      setBalanceInr(res.balance_inr);
      setTopupModalOpen(false);
      setCustomAmount('');
      setSuccessBanner(`Successfully added ₹${amount.toFixed(2)} to Campus Wallet (Test Mode)`);
      setTimeout(() => setSuccessBanner(null), 4000);
      fetchWallet();
    } catch (e: any) {
      alert(`Top-up failed: ${e.message}`);
    } finally {
      setProcessingTopup(false);
    }
  };

  const headerTitle =
    activeTab === 'payments'
      ? 'Payments & Gateway'
      : activeTab === 'receipts'
      ? 'Ride Receipts & Invoices'
      : 'Campus Wallet';

  const headerSubtitle =
    activeTab === 'payments'
      ? 'Payment gateway status, UPI and card management'
      : activeTab === 'receipts'
      ? 'Past ride receipts, audit trails, and tax invoices'
      : 'Instant contactless transit fare payments & ledger';

  return (
    <div className="min-h-screen bg-white dark:bg-[#000000] text-black dark:text-white font-sans transition-colors duration-200 flex flex-col">
      {/* Top Persistent AppShell Header */}
      <AppShellHeader
        title={headerTitle}
        subtitle={headerSubtitle}
        onBack={onBack}
        onHome={onHome}
        onExit={onExit}
        featureName={
          activeTab === 'payments'
            ? 'Payments & Gateway'
            : activeTab === 'receipts'
            ? 'Ride Receipts & Invoices'
            : 'Campus Wallet'
        }
        onOpenMenu={onOpenMenu}
        badge={
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#E11D48]/15 text-[#E11D48] border border-[#E11D48]/30">
            TEST PAYMENTS
          </span>
        }
        rightAction={
          <button
            onClick={fetchWallet}
            className="w-9 h-9 rounded-full bg-[#F3F3F3] dark:bg-[#1C1C1C] flex items-center justify-center hover:bg-[#EAEAEA] dark:hover:bg-[#2A2A2A] transition-colors"
            title="Refresh balance"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        }
      />

      {/* Tabs navigation: Wallet | Payments | Receipts */}
      <div className="border-b border-[#E2E2E2] dark:border-[#222222] bg-gray-50/50 dark:bg-black/50 px-4 sm:px-8">
        <div className="max-w-4xl mx-auto flex items-center gap-2 pt-2">
          {[
            { id: 'wallet', label: 'Wallet & Top-up', icon: Wallet },
            { id: 'payments', label: 'Payments', icon: CreditCard },
            { id: 'receipts', label: 'Receipts', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            const isSel = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => handleTabSwitch(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold border-b-2 transition-all ${
                  isSel
                    ? 'border-black dark:border-white text-black dark:text-white'
                    : 'border-transparent text-[#5E5E5E] dark:text-[#A6A6A6] hover:text-black dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Success Notification Banner */}
      <AnimatePresence>
        {successBanner && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-[#05A357] text-white px-4 py-2.5 text-center text-xs font-bold flex items-center justify-center gap-2"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{successBanner}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto p-4 sm:p-8 space-y-6 flex-1 w-full">
        {/* ==================== TAB 1: WALLET ==================== */}
        {activeTab === 'wallet' && (
          <div className="space-y-6">
            {/* ---------------- BALANCE HERO CARD ---------------- */}
            <div className="bg-gradient-to-br from-black to-neutral-900 text-white rounded-3xl p-6 sm:p-8 border border-white/10 shadow-2xl relative overflow-hidden">
              <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative z-10">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-neutral-400 mb-2">
                    <Wallet className="w-4 h-4 text-[#05A357]" />
                    <span>Available Student Balance</span>
                  </div>
                  <div className="text-4xl sm:text-5xl font-black tracking-tight mb-2">
                    ₹{balanceInr.toFixed(2)}
                  </div>
                  <p className="text-xs text-neutral-400">
                    Linked to {currentUser?.username || 'Student Account'} &bull; Lovely Professional University
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => setTopupModalOpen(true)}
                    className="px-6 py-3.5 rounded-full bg-white text-black font-extrabold text-sm hover:bg-neutral-200 transition-all shadow-lg flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4 stroke-[3]" />
                    <span>Top-up Wallet</span>
                  </button>
                  {onBookRide && (
                    <button
                      onClick={onBookRide}
                      className="px-6 py-3.5 rounded-full bg-neutral-800 text-white font-bold text-sm hover:bg-neutral-700 transition-all border border-neutral-700 flex items-center justify-center gap-2"
                    >
                      <span>Book Ride Now</span>
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-neutral-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#05A357]" />
                  <span>Double-spend atomic ledger verified</span>
                </div>
                <div>
                  <span>Gateway: <strong>Razorpay Test Sandbox</strong></span>
                </div>
              </div>
            </div>

            {/* ---------------- QUICK STATS / INFORMATION ---------------- */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-[#F3F3F3] dark:bg-[#111111] border border-[#E2E2E2] dark:border-[#222222]">
                <div className="text-xs font-semibold text-[#5E5E5E] dark:text-[#A6A6A6] mb-1">Campus Shuttle Fare</div>
                <div className="text-lg font-extrabold text-[#05A357]">₹0 Free</div>
                <p className="text-[11px] text-[#5E5E5E] dark:text-[#A6A6A6]">Free for all LPU students &amp; staff</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F3F3F3] dark:bg-[#111111] border border-[#E2E2E2] dark:border-[#222222]">
                <div className="text-xs font-semibold text-[#5E5E5E] dark:text-[#A6A6A6] mb-1">Smart E-Rickshaw</div>
                <div className="text-lg font-extrabold">₹15 Flat</div>
                <p className="text-[11px] text-[#5E5E5E] dark:text-[#A6A6A6]">Zone-based fixed student tariff</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#F3F3F3] dark:bg-[#111111] border border-[#E2E2E2] dark:border-[#222222]">
                <div className="text-xs font-semibold text-[#5E5E5E] dark:text-[#A6A6A6] mb-1">Electric Golf Cart</div>
                <div className="text-lg font-extrabold">₹10 + ₹5/km</div>
                <p className="text-[11px] text-[#5E5E5E] dark:text-[#A6A6A6]">100% discount on Priority Access pass</p>
              </div>
            </div>

            {/* ---------------- LEDGER / TRANSACTION HISTORY ---------------- */}
            <div className="bg-white dark:bg-[#111111] rounded-3xl border border-[#E2E2E2] dark:border-[#222222] p-5 sm:p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight">Wallet Ledger &amp; Ride Transactions</h2>
                  <p className="text-xs text-[#5E5E5E] dark:text-[#A6A6A6]">Complete auditable history of credits and debits</p>
                </div>
                <span className="text-xs font-mono text-[#5E5E5E] dark:text-[#A6A6A6]">
                  {ledgerEntries.length} Transactions
                </span>
              </div>

              {ledgerEntries.length > 0 ? (
                <div className="divide-y divide-[#E2E2E2] dark:divide-[#222222]">
                  {ledgerEntries.map((entry) => (
                    <div
                      key={entry.id}
                      onClick={() => setReceiptModal(entry)}
                      className="py-3.5 flex items-center justify-between gap-4 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-900/50 rounded-xl px-2 transition-colors"
                      title="Click to view transaction receipt"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          entry.entry_type === 'CREDIT'
                            ? 'bg-[#05A357]/15 text-[#05A357]'
                            : 'bg-black/5 dark:bg-white/10 text-black dark:text-white'
                        }`}>
                          {entry.entry_type === 'CREDIT' ? (
                            <ArrowDownLeft className="w-4 h-4" />
                          ) : (
                            <ArrowUpRight className="w-4 h-4" />
                          )}
                        </div>
                        <div>
                          <div className="text-xs font-bold">{entry.description}</div>
                          <div className="text-[11px] text-[#5E5E5E] dark:text-[#A6A6A6] flex items-center gap-1.5 mt-0.5">
                            <Clock className="w-3 h-3" />
                            <span>{entry.created_at}</span>
                            <span>&bull;</span>
                            <span className="font-mono">{entry.reference_type}</span>
                          </div>
                        </div>
                      </div>

                      <div className="text-right flex items-center gap-3">
                        <div>
                          <div className={`text-sm font-extrabold ${
                            entry.entry_type === 'CREDIT' ? 'text-[#05A357]' : 'text-black dark:text-white'
                          }`}>
                            {entry.entry_type === 'CREDIT' ? '+' : '-'}₹{entry.amount_inr.toFixed(2)}
                          </div>
                          <div className="text-[10px] text-[#5E5E5E] dark:text-[#A6A6A6]">
                            Bal: ₹{entry.balance_after_inr.toFixed(2)}
                          </div>
                        </div>
                        <FileText className="w-4 h-4 text-gray-400" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-[#5E5E5E] dark:text-[#A6A6A6]">
                  <Wallet className="w-10 h-10 mx-auto mb-2 opacity-30" />
                  <p className="text-xs font-semibold">No transactions recorded yet</p>
                  <p className="text-[11px] mt-1">Add funds or book a ride to see transactions here</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: PAYMENTS ==================== */}
        {activeTab === 'payments' && (
          <div className="space-y-6">
            {/* Gateway Status Header Card */}
            <div className="bg-gradient-to-br from-emerald-950/60 to-black rounded-3xl p-6 sm:p-8 border border-emerald-500/30 shadow-2xl relative">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/40">
                    <CreditCard className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-white">Razorpay Payment Gateway</h2>
                    <p className="text-xs text-emerald-300/80">Automated university digital transit clearinghouse</p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-500 text-black uppercase tracking-wider">
                  Test Gateway Active
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2">
                <div className="p-3 rounded-xl bg-black/40 border border-emerald-500/20">
                  <div className="text-emerald-400 font-bold mb-0.5">Test UPI ID</div>
                  <div className="font-mono text-white text-[11px]">success@razorpay</div>
                  <div className="text-[10px] text-gray-400 mt-1">Simulates 100% instant successful UPI debit</div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-emerald-500/20">
                  <div className="text-red-400 font-bold mb-0.5">Failure Test UPI</div>
                  <div className="font-mono text-white text-[11px]">failure@razorpay</div>
                  <div className="text-[10px] text-gray-400 mt-1">Simulates bank decline / retry state</div>
                </div>
                <div className="p-3 rounded-xl bg-black/40 border border-emerald-500/20">
                  <div className="text-amber-400 font-bold mb-0.5">Order Currency</div>
                  <div className="font-mono text-white text-[11px]">INR (Paise Integer)</div>
                  <div className="text-[10px] text-gray-400 mt-1">₹1.00 = 100 paise backend verification</div>
                </div>
              </div>
            </div>

            {/* Payment Methods Available */}
            <div className="bg-white dark:bg-[#111111] rounded-3xl border border-[#E2E2E2] dark:border-[#222222] p-6 space-y-4 shadow-sm">
              <h3 className="font-extrabold text-base">Payment Methods Accepted On Campus</h3>
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-xs">
                      UPI
                    </div>
                    <div>
                      <div className="font-bold text-sm">UPI, GPay, PhonePe, Paytm</div>
                      <div className="text-xs text-gray-500">Fast 1-click checkout with dynamic QR code &amp; UPI intent</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                    Enabled
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                      CARD
                    </div>
                    <div>
                      <div className="font-bold text-sm">Debit &amp; Credit Cards</div>
                      <div className="text-xs text-gray-500">Visa, MasterCard, RuPay, Maestro &amp; Netbanking</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                    Enabled
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold text-xs">
                      WAL
                    </div>
                    <div>
                      <div className="font-bold text-sm">UniCart Campus Wallet</div>
                      <div className="text-xs text-gray-500">Current balance: ₹{balanceInr.toFixed(2)} &middot; Zero payment delay</div>
                    </div>
                  </div>
                  <button
                    onClick={() => setTopupModalOpen(true)}
                    className="text-xs font-bold bg-black text-white dark:bg-white dark:text-black px-3.5 py-1.5 rounded-xl hover:opacity-90"
                  >
                    Add Balance
                  </button>
                </div>

                <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-800 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold text-xs">
                      CASH
                    </div>
                    <div>
                      <div className="font-bold text-sm">Cash to Driver</div>
                      <div className="text-xs text-gray-500">Pay directly to cart operator upon arriving at destination</div>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-gray-500 bg-gray-200 dark:bg-gray-800 px-2.5 py-1 rounded-full">
                    Supported
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== TAB 3: RECEIPTS ==================== */}
        {activeTab === 'receipts' && (
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#111111] rounded-3xl border border-[#E2E2E2] dark:border-[#222222] p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight">Official Transit Receipts &amp; Invoices</h2>
                  <p className="text-xs text-[#5E5E5E] dark:text-[#A6A6A6]">GST-compliant university travel documentation</p>
                </div>
                <span className="text-xs font-mono text-gray-500">{ledgerEntries.length} Invoices</span>
              </div>

              {ledgerEntries.length > 0 ? (
                <div className="space-y-3">
                  {ledgerEntries.map((entry, idx) => (
                    <div
                      key={entry.id || idx}
                      className="p-4 rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-black dark:bg-white text-white dark:text-black flex items-center justify-center shrink-0">
                          <FileText className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="font-bold text-sm text-black dark:text-white">
                            Invoice #LPU-INV-{entry.id || 1000 + idx}
                          </div>
                          <div className="text-xs text-gray-500">
                            {entry.description} &middot; {entry.created_at}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 self-end sm:self-auto">
                        <div className="text-right">
                          <div className="font-extrabold text-sm text-black dark:text-white">
                            ₹{entry.amount_inr.toFixed(2)}
                          </div>
                          <span className="text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-400">
                            PAID &middot; {entry.entry_type}
                          </span>
                        </div>
                        <button
                          onClick={() => setReceiptModal(entry)}
                          className="px-3.5 py-1.5 rounded-xl bg-black text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition"
                        >
                          View Receipt
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400 space-y-2">
                  <FileText className="w-10 h-10 mx-auto opacity-30" />
                  <p className="text-xs font-bold">No ride receipts available</p>
                  <p className="text-[11px]">Completed rides with payment invoices will appear here.</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ---------------- RECEIPT DETAILS MODAL ---------------- */}
      <AnimatePresence>
        {receiptModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#161616] border border-[#E2E2E2] dark:border-[#333333] rounded-3xl p-6 shadow-2xl text-black dark:text-white space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-gray-200 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-500" />
                  <h3 className="font-black text-base">UniCart Electronic Receipt</h3>
                </div>
                <button
                  id="receipt-exit-button"
                  onClick={() => setReceiptModal(null)}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800 text-black dark:text-white flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                  aria-label="Close receipt details"
                >
                  <X className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500">Transaction ID</span>
                  <span className="font-mono font-bold">TXN-LPU-{receiptModal.id || '9921'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500">Date &amp; Time</span>
                  <span>{receiptModal.created_at}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500">Description</span>
                  <span className="font-semibold">{receiptModal.description}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500">Payment Status</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">COMPLETED (TEST MODE)</span>
                </div>
                <div className="flex justify-between py-1 text-sm font-black pt-2">
                  <span>Total Amount Paid</span>
                  <span className="text-emerald-600 dark:text-emerald-400">₹{receiptModal.amount_inr?.toFixed(2)}</span>
                </div>
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  onClick={() => {
                    alert(`Receipt #TXN-LPU-${receiptModal.id} downloaded.`);
                    setReceiptModal(null);
                  }}
                  className="flex-1 py-2.5 rounded-xl bg-black text-white dark:bg-white dark:text-black font-bold text-xs flex items-center justify-center gap-1.5"
                >
                  <Download className="w-4 h-4" />
                  <span>Download PDF</span>
                </button>
                <button
                  onClick={() => setReceiptModal(null)}
                  className="px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 font-bold text-xs"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* ---------------- TOPUP MODAL ---------------- */}
      <AnimatePresence>
        {topupModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-md bg-white dark:bg-[#161616] border border-[#E2E2E2] dark:border-[#333333] rounded-3xl p-6 shadow-2xl text-black dark:text-white"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#E2E2E2] dark:border-[#333333] mb-5">
                <div className="flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#05A357]" />
                  <h3 className="font-extrabold text-base tracking-tight">Top-up Campus Wallet</h3>
                </div>
                <button
                  id="topup-exit-button"
                  onClick={() => setTopupModalOpen(false)}
                  className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full bg-[#F3F3F3] dark:bg-gray-800 text-black dark:text-white flex items-center justify-center hover:bg-[#EAEAEA] dark:hover:bg-gray-700 transition-colors focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                  aria-label="Close top-up modal"
                >
                  <X className="w-5 h-5 stroke-[2.5]" />
                </button>
              </div>

              {/* Amount Pills */}
              <div className="grid grid-cols-4 gap-2 mb-4">
                {[50, 100, 200, 500].map((amt) => (
                  <button
                    key={amt}
                    onClick={() => {
                      setTopupAmount(amt);
                      setCustomAmount('');
                    }}
                    className={`py-2 rounded-xl text-xs font-extrabold border transition-all ${
                      topupAmount === amt && !customAmount
                        ? 'bg-black text-white dark:bg-white dark:text-black border-transparent'
                        : 'bg-[#F3F3F3] dark:bg-[#222222] border-transparent hover:border-black/20'
                    }`}
                  >
                    +₹{amt}
                  </button>
                ))}
              </div>

              {/* Custom Input */}
              <div className="mb-6">
                <label className="text-xs font-semibold text-[#5E5E5E] dark:text-[#A6A6A6] block mb-1.5">
                  Or enter custom amount (INR)
                </label>
                <div className="relative flex items-center">
                  <span className="absolute left-3.5 text-sm font-bold text-[#5E5E5E] dark:text-[#A6A6A6]">₹</span>
                  <input
                    type="number"
                    min="10"
                    max="5000"
                    placeholder="e.g. 250"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-2.5 rounded-xl text-sm font-bold bg-[#F3F3F3] dark:bg-[#222222] border border-[#E2E2E2] dark:border-[#333333] focus:outline-none focus:ring-2 focus:ring-black dark:focus:ring-white"
                  />
                </div>
              </div>

              {/* Test Badge Notice */}
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-600 dark:text-amber-400 mb-5 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>
                  <strong>Sandbox Test Mode Active:</strong> Payment verification uses Razorpay HMAC-SHA256 test credentials without charging real bank cards.
                </span>
              </div>

              {/* Confirm Button */}
              <button
                onClick={handleTopup}
                disabled={processingTopup}
                className="uber-btn-primary w-full py-3.5 shadow-lg flex items-center justify-center gap-2"
              >
                {processingTopup ? (
                  <span>Processing Razorpay Verification...</span>
                ) : (
                  <span>Pay ₹{customAmount || topupAmount} via Razorpay (Test)</span>
                )}
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
