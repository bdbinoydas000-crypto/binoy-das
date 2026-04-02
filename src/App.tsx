/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useMemo, ReactNode, useEffect } from 'react';
import { 
  Calculator, 
  RotateCcw, 
  TrendingUp, 
  IndianRupee, 
  Percent, 
  Truck, 
  Package, 
  RefreshCcw, 
  Megaphone, 
  ChevronRight,
  Info,
  History,
  Trash2,
  BarChart3,
  X,
  Download
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';

interface CalculationResult {
  sellingPrice: number;
  totalCommission: number;
  totalMarketing: number;
  totalReturns: number;
  totalGst: number;
  totalCosts: number;
  netProfit: number;
  margin: number;
}

interface HistoryItem extends CalculationResult {
  id: string;
  timestamp: number;
  buyingPrice: number;
  desiredProfit: number;
}

export default function App() {
  const [buyingPrice, setBuyingPrice] = useState<string>('');
  const [commission, setCommission] = useState<string>('20');
  const [shippingCost, setShippingCost] = useState<string>('50');
  const [packagingCost, setPackagingCost] = useState<string>('10');
  const [returnPercent, setReturnPercent] = useState<string>('5');
  const [marketingPercent, setMarketingPercent] = useState<string>('5');
  const [gstPercent, setGstPercent] = useState<string>('18');
  const [desiredProfit, setDesiredProfit] = useState<string>('');
  
  const [result, setResult] = useState<CalculationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showHistory, setShowHistory] = useState(false);

  // Load history from localStorage
  useEffect(() => {
    const savedHistory = localStorage.getItem('seller_profit_history');
    if (savedHistory) {
      try {
        setHistory(JSON.parse(savedHistory));
      } catch (e) {
        console.error("Failed to parse history", e);
      }
    }
  }, []);

  // Save history to localStorage
  useEffect(() => {
    localStorage.setItem('seller_profit_history', JSON.stringify(history));
  }, [history]);

  const calculate = () => {
    const bp = parseFloat(buyingPrice) || 0;
    const c = parseFloat(commission) || 0;
    const sc = parseFloat(shippingCost) || 0;
    const pc = parseFloat(packagingCost) || 0;
    const rp = parseFloat(returnPercent) || 0;
    const mp = parseFloat(marketingPercent) || 0;
    const gst = parseFloat(gstPercent) || 0;
    const dp = parseFloat(desiredProfit) || 0;

    const gstRate = gst / 100;
    const otherPercent = (c + rp + mp) / 100;
    
    // Formula accounting for GST included in Selling Price:
    // Profit = [SP / (1 + GST_rate)] - [BP + SC + PC + (C + R + M)% of SP]
    // SP = (BP + SC + PC + DP) / [1/(1 + GST_rate) - (C + R + M)/100]
    
    const denominator = (1 / (1 + gstRate)) - otherPercent;

    if (denominator <= 0) {
      setError("Total costs (Commission + Return + Marketing + GST) are too high to achieve this profit.");
      setResult(null);
      return;
    }

    setError(null);

    const sp = (bp + sc + pc + dp) / denominator;
    
    const totalGst = sp - (sp / (1 + gstRate));
    const totalCommission = (c / 100) * sp;
    const totalMarketing = (mp / 100) * sp;
    const totalReturns = (rp / 100) * sp;
    const totalCosts = bp + totalCommission + sc + pc + totalReturns + totalMarketing + totalGst;
    const netProfit = (sp / (1 + gstRate)) - (bp + totalCommission + sc + pc + totalReturns + totalMarketing);
    const margin = (netProfit / sp) * 100;

    const newResult = {
      sellingPrice: sp,
      totalCommission,
      totalMarketing,
      totalReturns,
      totalGst,
      totalCosts,
      netProfit,
      margin
    };

    setResult(newResult);

    // Add to history
    const historyItem: HistoryItem = {
      ...newResult,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      buyingPrice: bp,
      desiredProfit: dp
    };
    setHistory(prev => [historyItem, ...prev].slice(0, 50)); // Keep last 50
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    if (confirm("Are you sure you want to clear all history?")) {
      setHistory([]);
    }
  };

  const exportToCSV = () => {
    if (history.length === 0) return;

    const headers = [
      "Date",
      "Time",
      "Buying Price",
      "Desired Profit",
      "Selling Price",
      "Net Profit",
      "Margin (%)",
      "Total Commission",
      "Total Marketing",
      "Total Returns",
      "Total GST",
      "Total Costs"
    ];

    const rows = history.map(item => {
      const date = new Date(item.timestamp);
      return [
        `"${date.toLocaleDateString()}"`,
        `"${date.toLocaleTimeString()}"`,
        item.buyingPrice.toFixed(2),
        item.desiredProfit.toFixed(2),
        item.sellingPrice.toFixed(2),
        item.netProfit.toFixed(2),
        item.margin.toFixed(2),
        item.totalCommission.toFixed(2),
        item.totalMarketing.toFixed(2),
        item.totalReturns.toFixed(2),
        item.totalGst.toFixed(2),
        item.totalCosts.toFixed(2)
      ];
    });

    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n");

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `seller_profit_history_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const chartData = useMemo(() => {
    return [...history].reverse().map(item => ({
      time: new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      profit: parseFloat(item.netProfit.toFixed(2)),
      price: parseFloat(item.sellingPrice.toFixed(2))
    }));
  }, [history]);

  const reset = () => {
    setBuyingPrice('');
    setCommission('20');
    setShippingCost('50');
    setPackagingCost('10');
    setReturnPercent('5');
    setMarketingPercent('5');
    setGstPercent('18');
    setDesiredProfit('');
    setResult(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#1A1C1E] font-sans pb-12">
      {/* App Bar */}
      <header className="bg-white border-b border-[#E1E2E5] px-6 py-4 sticky top-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="bg-[#0061A4] p-2 rounded-xl">
            <Calculator className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-semibold tracking-tight">Seller Profit</h1>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setShowHistory(true)}
            className="p-2 hover:bg-[#F0F1F4] rounded-full transition-colors relative"
            title="History"
          >
            <History className="w-5 h-5 text-[#44474E]" />
            {history.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-[#0061A4] rounded-full" />
            )}
          </button>
          <button 
            onClick={reset}
            className="p-2 hover:bg-[#F0F1F4] rounded-full transition-colors"
            title="Reset"
          >
            <RotateCcw className="w-5 h-5 text-[#44474E]" />
          </button>
        </div>
      </header>

      <main className="max-w-md mx-auto px-4 mt-6 space-y-6">
        {/* Input Card */}
        <section className="bg-white rounded-3xl p-6 shadow-sm border border-[#E1E2E5]">
          <h2 className="text-sm font-medium text-[#44474E] uppercase tracking-wider mb-6 flex items-center gap-2">
            <Info className="w-4 h-4" />
            Cost Details
          </h2>
          
          <div className="space-y-5">
            <InputField 
              label="Buying Price" 
              value={buyingPrice} 
              onChange={setBuyingPrice} 
              icon={<IndianRupee className="w-4 h-4" />} 
              placeholder="0.00"
            />
            
            <div className="grid grid-cols-2 gap-4">
              <InputField 
                label="Commission" 
                value={commission} 
                onChange={setCommission} 
                icon={<Percent className="w-4 h-4" />} 
                placeholder="%"
              />
              <InputField 
                label="Marketing" 
                value={marketingPercent} 
                onChange={setMarketingPercent} 
                icon={<Megaphone className="w-4 h-4" />} 
                placeholder="%"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InputField 
                label="Shipping" 
                value={shippingCost} 
                onChange={setShippingCost} 
                icon={<Truck className="w-4 h-4" />} 
                placeholder="0.00"
              />
              <InputField 
                label="Packaging" 
                value={packagingCost} 
                onChange={setPackagingCost} 
                icon={<Package className="w-4 h-4" />} 
                placeholder="0.00"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <InputField 
                label="Return %" 
                value={returnPercent} 
                onChange={setReturnPercent} 
                icon={<RefreshCcw className="w-4 h-4" />} 
                placeholder="%"
              />
              <InputField 
                label="GST %" 
                value={gstPercent} 
                onChange={setGstPercent} 
                icon={<Percent className="w-4 h-4" />} 
                placeholder="%"
              />
            </div>

            <InputField 
              label="Desired Profit" 
              value={desiredProfit} 
              onChange={setDesiredProfit} 
              icon={<TrendingUp className="w-4 h-4" />} 
              placeholder="0.00"
              highlight
            />
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-4 text-sm text-[#BA1A1A] bg-[#FFDAD6] p-3 rounded-xl"
            >
              {error}
            </motion.p>
          )}

          <button
            onClick={calculate}
            className="w-full mt-8 bg-[#0061A4] text-white py-4 rounded-2xl font-semibold text-lg shadow-lg shadow-[#0061A4]/20 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
          >
            Calculate Profit
            <ChevronRight className="w-5 h-5" />
          </button>
        </section>

        {/* Results Section */}
        <AnimatePresence>
          {result && (
            <motion.section
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="space-y-4"
            >
              <div className="bg-[#D1E4FF] rounded-3xl p-6 border border-[#ADC6FF]">
                <p className="text-[#001D36] text-sm font-medium uppercase tracking-wider mb-1">Recommended Selling Price</p>
                <h3 className="text-4xl font-bold text-[#001D36]">₹{result.sellingPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <ResultCard 
                  label="Net Profit" 
                  value={`₹${result.netProfit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`} 
                  color="bg-[#D3E8D3] text-[#002107]"
                />
                <ResultCard 
                  label="Margin" 
                  value={`${result.margin.toFixed(1)}%`} 
                  color="bg-[#EADDFF] text-[#21005D]"
                />
              </div>

              <div className="bg-white rounded-3xl p-6 shadow-sm border border-[#E1E2E5] space-y-4">
                <h4 className="text-sm font-semibold text-[#44474E] uppercase tracking-wider">Breakdown</h4>
                <div className="space-y-3">
                  <BreakdownItem label="Buying Price" value={parseFloat(buyingPrice) || 0} />
                  <BreakdownItem label="GST (18%)" value={result.totalGst} />
                  <BreakdownItem label="Commission Fee" value={result.totalCommission} />
                  <BreakdownItem label="Marketing Cost" value={result.totalMarketing} />
                  <BreakdownItem label="Shipping & Pkg" value={(parseFloat(shippingCost) || 0) + (parseFloat(packagingCost) || 0)} />
                  <BreakdownItem label="Return Provision" value={result.totalReturns} />
                  <div className="pt-2 border-t border-[#E1E2E5] flex justify-between items-center font-bold">
                    <span>Total Cost</span>
                    <span>₹{result.totalCosts.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                  </div>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </main>

      {/* History Drawer */}
      <AnimatePresence>
        {showHistory && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowHistory(false)}
              className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-[#F7F9FC] z-50 shadow-2xl flex flex-col"
            >
              <div className="bg-white border-b border-[#E1E2E5] px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <History className="w-5 h-5 text-[#0061A4]" />
                  <h2 className="text-lg font-semibold">Calculation History</h2>
                </div>
                <button 
                  onClick={() => setShowHistory(false)}
                  className="p-2 hover:bg-[#F0F1F4] rounded-full transition-colors"
                >
                  <X className="w-5 h-5 text-[#44474E]" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {history.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-40">
                    <History className="w-16 h-16" />
                    <p className="text-lg font-medium">No history yet</p>
                    <p className="text-sm">Your calculations will appear here</p>
                  </div>
                ) : (
                  <>
                    {/* Trends Chart */}
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-[#E1E2E5] space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-[#44474E] uppercase tracking-wider flex items-center gap-2">
                          <BarChart3 className="w-4 h-4" />
                          Profit Trends
                        </h3>
                      </div>
                      <div className="h-48 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={chartData}>
                            <defs>
                              <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="5%" stopColor="#0061A4" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#0061A4" stopOpacity={0}/>
                              </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E1E2E5" />
                            <XAxis dataKey="time" hide />
                            <YAxis hide domain={['auto', 'auto']} />
                            <Tooltip 
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                              formatter={(value: number) => [`₹${value}`, 'Profit']}
                            />
                            <Area 
                              type="monotone" 
                              dataKey="profit" 
                              stroke="#0061A4" 
                              fillOpacity={1} 
                              fill="url(#colorProfit)" 
                              strokeWidth={2}
                            />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* History List */}
                    <div className="space-y-4">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-xs font-bold text-[#44474E] uppercase tracking-wider">Recent Calculations</h3>
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={exportToCSV}
                            className="text-xs font-semibold text-[#0061A4] hover:underline flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            Export CSV
                          </button>
                          <button 
                            onClick={clearHistory}
                            className="text-xs font-semibold text-[#BA1A1A] hover:underline"
                          >
                            Clear All
                          </button>
                        </div>
                      </div>
                      <div className="space-y-3">
                        {history.map((item) => (
                          <motion.div 
                            key={item.id}
                            layout
                            className="bg-white rounded-2xl p-4 shadow-sm border border-[#E1E2E5] group relative"
                          >
                            <div className="flex justify-between items-start mb-3">
                              <div>
                                <p className="text-[10px] font-bold text-[#44474E] uppercase tracking-wider">
                                  {new Date(item.timestamp).toLocaleDateString()} • {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </p>
                                <h4 className="text-xl font-bold text-[#1A1C1E]">₹{item.sellingPrice.toLocaleString('en-IN')}</h4>
                              </div>
                              <button 
                                onClick={() => deleteHistoryItem(item.id)}
                                className="p-2 text-[#BA1A1A] opacity-0 group-hover:opacity-100 transition-opacity hover:bg-[#FFDAD6] rounded-lg"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            <div className="grid grid-cols-3 gap-2">
                              <div className="bg-[#F0F4F8] rounded-xl p-2">
                                <span className="text-[8px] font-bold text-[#44474E] uppercase block">Buying</span>
                                <span className="text-xs font-bold">₹{item.buyingPrice.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="bg-[#D3E8D3] rounded-xl p-2">
                                <span className="text-[8px] font-bold text-[#002107] uppercase block">Profit</span>
                                <span className="text-xs font-bold">₹{item.netProfit.toLocaleString('en-IN')}</span>
                              </div>
                              <div className="bg-[#EADDFF] rounded-xl p-2">
                                <span className="text-[8px] font-bold text-[#21005D] uppercase block">Margin</span>
                                <span className="text-xs font-bold">{item.margin.toFixed(1)}%</span>
                              </div>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function InputField({ 
  label, 
  value, 
  onChange, 
  icon, 
  placeholder,
  highlight = false
}: { 
  label: string; 
  value: string; 
  onChange: (v: string) => void; 
  icon: ReactNode;
  placeholder: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-semibold text-[#44474E] ml-1">{label}</label>
      <div className={`relative flex items-center rounded-2xl border transition-all ${highlight ? 'border-[#0061A4] bg-[#F0F4F8]' : 'border-[#C4C6CF] focus-within:border-[#0061A4] focus-within:ring-1 focus-within:ring-[#0061A4]'}`}>
        <div className="absolute left-4 text-[#44474E]">
          {icon}
        </div>
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full py-3.5 pl-11 pr-4 bg-transparent outline-none text-base font-medium placeholder:text-[#919191]"
        />
      </div>
    </div>
  );
}

function ResultCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className={`${color} rounded-2xl p-4 flex flex-col gap-1`}>
      <span className="text-[10px] font-bold uppercase tracking-widest opacity-70">{label}</span>
      <span className="text-xl font-bold">{value}</span>
    </div>
  );
}

function BreakdownItem({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between items-center text-sm">
      <span className="text-[#44474E]">{label}</span>
      <span className="font-medium text-[#1A1C1E]">₹{value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
    </div>
  );
}
