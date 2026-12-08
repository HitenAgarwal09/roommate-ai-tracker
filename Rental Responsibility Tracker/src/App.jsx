import React, { useState } from 'react';
import { useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Toast from './components/Toast';
import DashboardView from './components/Dashboard/DashboardView';
import RentUtilitiesView from './components/RentUtilities/RentUtilitiesView';
import ExpensesView from './components/Expenses/ExpensesView';
import ChoresView from './components/Chores/ChoresView';
import AIInsightsView from './components/AIInsights/AIInsightsView';
import SustainabilityView from './components/Sustainability/SustainabilityView';

import SettleUpModal from './components/Expenses/SettleUpModal';
import AddExpenseModal from './components/Expenses/AddExpenseModal';
import AddBillModal from './components/RentUtilities/AddBillModal';
import AddChoreModal from './components/Chores/AddChoreModal';
import SwapChoreModal from './components/Chores/SwapChoreModal';
import AuthFlowView from './components/Auth/AuthFlowView';

export default function App() {
  const { activeTab, authSession, household, backendConnected } = useApp();

  // Modals state
  const [isSettleOpen, setIsSettleOpen] = useState(false);
  const [settleInitialData, setSettleInitialData] = useState(null);

  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);
  const [isAddBillOpen, setIsAddBillOpen] = useState(false);
  const [isAddChoreOpen, setIsAddChoreOpen] = useState(false);
  const [swapTargetChore, setSwapTargetChore] = useState(null);

  const handleOpenSettle = (data = null) => {
    setSettleInitialData(data);
    setIsSettleOpen(true);
  };

  const handleOpenEditExpense = (expense) => {
    setEditingExpense(expense);
    setIsAddExpenseOpen(true);
  };

  // Gate: Sign In -> Create/Join Flat -> Dashboard
  if (!authSession || !authSession.hasHousehold) {
    return (
      <>
        <AuthFlowView />
        <Toast />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-canvas-bg text-ink-primary selection:bg-signal-orange selection:text-white">
      <Navbar
        onOpenAddExpense={() => {
          setEditingExpense(null);
          setIsAddExpenseOpen(true);
        }}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <DashboardView
            onOpenSettleModal={handleOpenSettle}
            onOpenAddExpense={() => {
              setEditingExpense(null);
              setIsAddExpenseOpen(true);
            }}
            onOpenAddBill={() => setIsAddBillOpen(true)}
          />
        )}

        {activeTab === 'bills' && (
          <RentUtilitiesView
            onOpenAddBill={() => setIsAddBillOpen(true)}
          />
        )}

        {activeTab === 'expenses' && (
          <ExpensesView
            onOpenAddExpense={() => {
              setEditingExpense(null);
              setIsAddExpenseOpen(true);
            }}
            onOpenEditExpense={handleOpenEditExpense}
            onOpenSettleModal={handleOpenSettle}
          />
        )}

        {activeTab === 'chores' && (
          <ChoresView
            onOpenAddChore={() => setIsAddChoreOpen(true)}
            onOpenSwapModal={(chore) => setSwapTargetChore(chore)}
          />
        )}

        {activeTab === 'ai-insights' && (
          <AIInsightsView />
        )}

        {activeTab === 'sustainability' && (
          <SustainabilityView />
        )}
      </main>

      {/* Modals */}
      <SettleUpModal
        isOpen={isSettleOpen}
        onClose={() => setIsSettleOpen(false)}
        initialData={settleInitialData}
      />

      <AddExpenseModal
        isOpen={isAddExpenseOpen}
        onClose={() => {
          setIsAddExpenseOpen(false);
          setEditingExpense(null);
        }}
        initialExpense={editingExpense}
      />

      <AddBillModal
        isOpen={isAddBillOpen}
        onClose={() => setIsAddBillOpen(false)}
      />

      <AddChoreModal
        isOpen={isAddChoreOpen}
        onClose={() => setIsAddChoreOpen(false)}
      />

      <SwapChoreModal
        isOpen={Boolean(swapTargetChore)}
        onClose={() => setSwapTargetChore(null)}
        chore={swapTargetChore}
      />

      {/* Global Notifications */}
      <Toast />

      {/* Minimal Swiss-Industrial Footer */}
      <footer className="mt-auto border-t border-border-hairline bg-canvas-bg py-5">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[12px] text-ink-secondary">
          <div>
            <span className="font-bold text-ink-primary">RoomMate AI v2.0</span>
            <span className="mx-2">•</span>
            <span>{household.name}</span>
          </div>

          <div className="flex items-center gap-2">
            <span>Exact Integer-Paise Settled</span>
            <span className={`w-2 h-2 rounded-full ${backendConnected ? 'bg-signal-orange' : 'bg-ink-secondary'}`} />
            <span className="text-signal-orange font-semibold">
              {backendConnected ? 'System Online' : 'Local Mode'}
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
